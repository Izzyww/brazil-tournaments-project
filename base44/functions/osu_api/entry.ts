// osu! API proxy for the mappool manager + public profile lookups: fetch a beatmap (with mod-adjusted SR
// via the attributes endpoint) and fetch a multiplayer match (lobby) with scores.
// Staff-gated — verified by the caller's osu! access token against the AdminUser
// table (roles admin/pooler), with the hardcoded super-admin (ADMIN_OSU_IDS)
// always treated as admin. The "user" lookup stays public.

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { getAppToken, getBeatmap, getBeatmapAttrs, getBeatmapsBatch, getMatch, getUser } from "../../shared/osuApi.ts";

const ADMIN_OSU_IDS = ["15225729"];

async function osuMe(accessToken) {
  if (!accessToken) return null;
  const meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
  });
  if (!meRes.ok) return null;
  return await meRes.json();
}

// Verify the caller is staff with at least one role. Returns roles + profile.
async function verifyStaff(accessToken, svc) {
  const p = await osuMe(accessToken);
  if (!p) return null;
  const osuId = String(p.id);
  let roles = [];
  try {
    const rows = await svc.entities.AdminUser.filter({ osu_user_id: osuId });
    if (rows && rows.length > 0 && Array.isArray(rows[0].roles)) roles = rows[0].roles;
  } catch (_) {}
  if (ADMIN_OSU_IDS.includes(osuId) && !roles.includes("admin")) roles = [...roles, "admin"];
  if (!roles.length) return null;
  return { profile: p, roles, osuId };
}

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));

    // Public: osu! profile lookup by id (used by the player profile page).
    if (body.action === "user") {
      if (!body.osu_user_id) return Response.json({ error: "osu_user_id required" }, { status: 400 });
      const token = await getAppToken();
      const data = await getUser(token, body.osu_user_id);
      return Response.json(data);
    }

    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const staff = await verifyStaff(body.access_token, svc);
    if (!staff) return Response.json({ error: "Unauthorized — not staff or session expired." }, { status: 401 });
    // beatmap + match are pooling tools — admin or pooler role required.
    if (!staff.roles.includes("admin") && !staff.roles.includes("pooler")) {
      return Response.json({ error: "Forbidden — your role cannot perform this action." }, { status: 403 });
    }

    if (body.action === "beatmap") {
      if (!body.beatmap_id)
        return Response.json({ error: "beatmap_id required" }, { status: 400 });
      const token = await getAppToken();
      const mods = Array.isArray(body.mods) ? body.mods : [];
      const data = await getBeatmap(token, body.beatmap_id, mods);
      return Response.json(data);
    }

    if (body.action === "match") {
      if (!body.match_id)
        return Response.json({ error: "match_id required" }, { status: 400 });
      const token = await getAppToken();
      const data = await getMatch(token, body.match_id);
      return Response.json(data);
    }

    if (body.action === "collection") {
      const col = String(body.collection || "").trim();
      if (!col) return Response.json({ error: "collection link/id required" }, { status: 400 });
      const m = col.match(/collections\/(\d+)/) || (/^\d+$/.test(col) ? [null, col] : null);
      const colId = m && m[1];
      if (!colId) return Response.json({ error: "Não foi possível identificar o ID da coleção." }, { status: 400 });

      let meta;
      try {
        const r = await fetch(`https://osucollector.com/api/collections/${colId}`);
        if (!r.ok) throw new Error("collection fetch failed: " + r.status);
        meta = await r.json();
      } catch (e) {
        return Response.json({ error: "Não foi possível ler a coleção: " + e.message }, { status: 502 });
      }
      const ids = [];
      for (const s of meta.beatmapsets || []) for (const b of s.beatmaps || []) ids.push(b.id);
      if (!ids.length) return Response.json({ error: "Coleção vazia." }, { status: 400 });
      if (ids.length > 2000) return Response.json({ error: "Coleção muito grande (máx 2000 mapas)." }, { status: 400 });

      const token = await getAppToken();
      const bms = await getBeatmapsBatch(token, ids);

      const f = body;
      const ok = (v, lo, hi) => v != null && (lo == null || v >= lo) && (hi == null || v <= hi);
      const shaped = [];
      for (const b of bms) {
        const sr = b.difficulty_rating;
        if (!ok(sr, f.sr_min, f.sr_max)) continue;
        if (!ok(b.bpm, f.bpm_min, f.bpm_max)) continue;
        if (!ok(b.ar, f.ar_min, f.ar_max)) continue;
        if (!ok(b.cs, f.cs_min, f.cs_max)) continue;
        const set = b.beatmapset || {};
        const avail = set.availability || {};
        shaped.push({
          beatmap_id: String(b.id),
          beatmapset_id: String(set.id || ""),
          title: set.title || b.title || "",
          artist: set.artist || "",
          version: b.version || "",
          creator: set.creator || "",
          base_sr: sr,
          bpm: b.bpm,
          length: b.total_length,
          cs: b.cs,
          ar: b.ar,
          od: b.accuracy,
          hp: b.drain,
          combo: b.max_combo,
          count_circles: b.count_circles,
          count_sliders: b.count_sliders,
          count_spinners: b.count_spinners,
          cover: set.covers || null,
          disallowed: avail.download_disabled === true || !!avail.more_information,
        });
      }
      const MAX = 200;
      return Response.json({
        collection: { id: colId, name: meta.name, count: ids.length, resolved: bms.length },
        total_matched: shaped.length,
        truncated: shaped.length > MAX,
        maps: shaped.slice(0, MAX),
      });
    }

    // ---- Resolve real modded SR for a batch of (beatmap_id, mod) ----
    // Used after bulk imports: the collection import only carries base metadata,
    // so modded_sr starts at base. This hits the attributes endpoint per map
    // (with backoff) and updates the matching PoolMap records in place. The
    // client fires it fire-and-forget; the PoolMap subscription refreshes the UI.
    if (body.action === "resolveAttrs") {
      const items = Array.isArray(body.items) ? body.items : [];
      const token = await getAppToken();
      const out = [];
      for (const it of items) {
        const modStr = String(it.mod || "NM");
        const mods = modStr === "NM" ? [] : (modStr.length <= 2 ? [modStr] : (modStr.match(/.{2}/g) || []));
        const attrs = await getBeatmapAttrs(token, it.beatmap_id, mods);
        if (attrs && attrs.star_rating != null) {
          out.push({ beatmap_id: String(it.beatmap_id), modded_sr: attrs.star_rating });
        }
        await new Promise((r) => setTimeout(r, 250));
      }
      if (body.pool_id) {
        for (const o of out) {
          const rows = await svc.entities.PoolMap.filter({ mappool_id: body.pool_id, beatmap_id: o.beatmap_id });
          for (const row of (rows || [])) {
            await svc.entities.PoolMap.update(row.id, { modded_sr: o.modded_sr });
          }
        }
      }
      return Response.json({ ok: true, resolved: out.length });
    }

    return Response.json({ error: "Unknown action (use 'user', 'beatmap', 'match' or 'collection')" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}