// osu! API proxy for the mappool manager + public profile lookups: fetch a beatmap (with mod-adjusted SR
// via the attributes endpoint) and fetch a multiplayer match (lobby) with scores.
// Staff-gated — verified by the caller's osu! access token against the AdminUser
// table (roles admin/pooler), with the hardcoded super-admin (ADMIN_OSU_IDS)
// always treated as admin. The "user" lookup stays public.

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { computeModdedAttrs, getBeatmapAttrs, getBeatmap, getBeatmapsBatch, getAppToken, getMatch, getUser, modToArray, searchUsers } from "../../shared/osuApi.ts";
// Bundle shared osu! transport revision 2026-09-12.5: strict rolling 30/minute, global cooldown.
import { verifyStaff, sessionToken } from "../../shared/staff.ts";
import { playerCacheResponse, upsertPlayerCache } from "../../shared/playerCache.ts";

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));

    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;

    // Public profile reads use the database first. Only a cache miss reaches osu!.
    if (body.action === "user_cached" || body.action === "user") {
      if (!body.osu_user_id) return Response.json({ error: "osu_user_id required" }, { status: 400 });
      if (body.action === "user_cached") {
        const cached = await svc.entities.PlayerCache.filter({ osu_user_id: String(body.osu_user_id) }, "-updated_date", 1);
        if (cached?.[0]) return Response.json(playerCacheResponse(cached[0]));
      }
      const token = () => getAppToken(svc);
      const data = await getUser(token, body.osu_user_id, svc);
      await upsertPlayerCache(svc, data);
      return Response.json(data);
    }

    if (body.action === "user_search") {
      const q = String(body.query || "").trim();
      if (!q) return Response.json({ error: "query required" }, { status: 400 });
      const token = () => getAppToken(svc);
      const results = await searchUsers(token, q, svc);
      return Response.json({ results });
    }

    if (body.action === "refresh_user") {
      if (!body.osu_user_id) return Response.json({ error: "osu_user_id required" }, { status: 400 });
      const staff = await verifyStaff(sessionToken(req, body), svc);
      if (!staff || !staff.roles.includes("admin")) return Response.json({ error: "Forbidden" }, { status: 403 });
      const data = await getUser(() => getAppToken(svc), body.osu_user_id, svc);
      await upsertPlayerCache(svc, data);
      return Response.json(data);
    }

    const staff = await verifyStaff(sessionToken(req, body), svc);
    if (!staff) return Response.json({ error: "Unauthorized — not staff or session expired." }, { status: 401 });
    // beatmap + match are pooling tools — admin or pooler role required.
    if (!staff.roles.includes("admin") && !staff.roles.includes("pooler")) {
      return Response.json({ error: "Forbidden — your role cannot perform this action." }, { status: 403 });
    }

    if (body.action === "beatmap") {
      if (!body.beatmap_id)
        return Response.json({ error: "beatmap_id required" }, { status: 400 });
      const token = () => getAppToken(svc);
      const mods = Array.isArray(body.mods) ? body.mods : [];
      const data = await getBeatmap(token, body.beatmap_id, mods, svc);
      return Response.json(data);
    }

    if (body.action === "match") {
      if (!body.match_id)
        return Response.json({ error: "match_id required" }, { status: 400 });
      const token = () => getAppToken(svc);
      const data = await getMatch(token, body.match_id, svc);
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

      const token = () => getAppToken(svc);
      const bms = await getBeatmapsBatch(token, ids, svc);

      const modStr = String(body.mod || "NM");
      const modArr = modToArray(modStr);
      const f = body;
      const ok = (v, lo, hi) => v != null && (lo == null || v >= lo) && (hi == null || v <= hi);

      // Shape base metadata for every resolved beatmap.
      const base = bms.map((b) => {
        const set = b.beatmapset || {};
        const avail = set.availability || {};
        return {
          beatmap_id: String(b.id),
          beatmapset_id: String(set.id || ""),
          title: set.title || b.title || "",
          artist: set.artist || "",
          version: b.version || "",
          creator: set.creator || "",
          base_sr: b.difficulty_rating,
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
        };
      });

      // Convert every map to the chosen mod first (BPM/AR/CS/OD/HP via the
      // official formula), then filter on the modded values.
      const converted = base.map((m) => ({ ...m, modded: computeModdedAttrs(m, modArr) }));
      let survivors = converted.filter((m) => {
        const a = m.modded;
        if (!ok(a.bpm, f.bpm_min, f.bpm_max)) return false;
        if (!ok(a.ar, f.ar_min, f.ar_max)) return false;
        if (!ok(a.cs, f.cs_min, f.cs_max)) return false;
        return true;
      });

      let truncated = false;
      const SR_CAP = 300;
      if (survivors.length > SR_CAP) { truncated = true; survivors = survivors.slice(0, SR_CAP); }

      // Modded SR comes from the osu! attributes endpoint (no formula for it).
      // NM maps just use base SR. Fetched in parallel with backoff.
      if (modArr.length > 0) {
        const srMap = new Map();
        let i = 0;
        const concurrency = 6;
        const worker = async () => {
          while (i < survivors.length) {
            const idx = i++;
            const s = survivors[idx];
            const a = await getBeatmapAttrs(token, s.beatmap_id, modArr, svc);
            if (a && a.star_rating != null) srMap.set(s.beatmap_id, a.star_rating);
          }
        };
        await Promise.all(Array.from({ length: concurrency }, worker));
        survivors = survivors.filter((m) => {
          const sr = srMap.get(m.beatmap_id);
          if (sr == null) return false;
          m.modded_sr = sr;
          m.modded.sr = sr;
          return ok(sr, f.sr_min, f.sr_max);
        });
      } else {
        survivors = survivors.filter((m) => {
          m.modded_sr = m.base_sr;
          m.modded.sr = m.base_sr;
          return ok(m.base_sr, f.sr_min, f.sr_max);
        });
      }

      const MAX = 200;
      if (survivors.length > MAX) truncated = true;
      const shaped = survivors.slice(0, MAX).map((m) => ({
        beatmap_id: m.beatmap_id,
        beatmapset_id: m.beatmapset_id,
        title: m.title,
        artist: m.artist,
        version: m.version,
        creator: m.creator,
        base_sr: m.base_sr,
        bpm: m.bpm,
        length: m.length,
        cs: m.cs,
        ar: m.ar,
        od: m.od,
        hp: m.hp,
        combo: m.combo,
        count_circles: m.count_circles,
        count_sliders: m.count_sliders,
        count_spinners: m.count_spinners,
        cover: m.cover,
        disallowed: m.disallowed,
        modded_sr: m.modded_sr,
        modded_attrs: m.modded,
      }));

      return Response.json({
        collection: { id: colId, name: meta.name, count: ids.length, resolved: bms.length, mod: modStr },
        total_matched: survivors.length,
        truncated,
        maps: shaped,
      });
    }

    // ---- Resolve real modded SR for a batch of (beatmap_id, mod) ----
    // Used after bulk imports: the collection import only carries base metadata,
    // so modded_sr starts at base. This hits the attributes endpoint per map
    // (with backoff) and updates the matching PoolMap records in place. The
    // client fires it fire-and-forget; the PoolMap subscription refreshes the UI.
    if (body.action === "resolveAttrs") {
      const items = Array.isArray(body.items) ? body.items : [];
      const token = () => getAppToken(svc);
      const out = [];
      for (const it of items) {
        const modStr = String(it.mod || "NM");
        const mods = modToArray(modStr);
        const attrs = await getBeatmapAttrs(token, it.beatmap_id, mods, svc);
        if (attrs && attrs.star_rating != null) {
          out.push({ beatmap_id: String(it.beatmap_id), mod: modStr, modded_sr: attrs.star_rating, attrs });
        }
        await new Promise((r) => setTimeout(r, 250));
      }
      if (body.pool_id) {
        for (const o of out) {
          const rows = await svc.entities.PoolMap.filter({ mappool_id: body.pool_id, beatmap_id: o.beatmap_id });
          for (const row of (rows || [])) {
            const base = row.cached_attrs || {};
            const modded = computeModdedAttrs({ ...base, base_sr: row.base_sr }, modToArray(o.mod));
            modded.sr = o.modded_sr;
            if (o.attrs?.approach_rate != null) modded.ar = o.attrs.approach_rate;
            if (o.attrs?.overall_difficulty != null) modded.od = o.attrs.overall_difficulty;
            await svc.entities.PoolMap.update(row.id, { modded_sr: o.modded_sr, modded_attrs: modded });
          }
        }
      }
      return Response.json({ ok: true, resolved: out.length });
    }

    return Response.json({ error: "Unknown action (use 'user_cached', 'refresh_user', 'beatmap', 'match' or 'collection')" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message, retry_after: error.retryAfter || null }, { status: error.status === 503 ? 503 : 500, headers: error.retryAfter ? { "Retry-After": String(error.retryAfter) } : {} });
  }
}