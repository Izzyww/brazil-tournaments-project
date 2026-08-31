// Dan score submission — the ONLY way a score enters the Dan leaderboard.
// Verifies the caller's osu! identity from their OAuth token (live /me), then
// derives osu_user_id / username / avatar_url SERVER-SIDE. The client cannot
// claim to be another player. Also enforces the map's completion requirement
// and the score cap server-side, so a hand-crafted request can't bypass them.
// DanScore RLS locks direct create/update/delete to admin; this function
// writes via the service role.

import { createClientFromRequest } from "npm:@base44/sdk@0.8.44";

const SCORE_CAP = 1_400_000;

async function osuMe(accessToken) {
  if (!accessToken) return null;
  let res = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    res = await fetch("https://osu.ppy.sh/api/v2/me", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
    });
    if (res.status !== 429) break;
    await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }
  if (!res || !res.ok) return null;
  return await res.json();
}

// Mirrors src/lib/danRanking.js meetsRequirement so the gate is enforced
// server-side, not just in the UI.
function meetsRequirement(rec, map) {
  if (!rec) return false;
  const t = map.requirement_type;
  if (!t || t === "none") return rec.score != null;
  if (t === "fc") return !!rec.fc;
  if (t === "min_score") return (rec.score ?? 0) >= (map.min_score ?? 0);
  if (t === "min_score_acc")
    return (
      (rec.score ?? 0) >= (map.min_score ?? 0) &&
      (rec.accuracy ?? 0) >= (map.min_acc ?? 0)
    );
  return true;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));

    // 1. Verify the caller is a real osu! user. The identity comes from osu's
    // /me — the client cannot supply it.
    const p = await osuMe(body.access_token);
    if (!p || !p.id) {
      return Response.json({ error: "Sessão osu! inválida — entre novamente." }, { status: 401 });
    }
    const osu_user_id = String(p.id);
    const username = p.username;
    const avatar_url = p.avatar_url;

    // 2. Validate required fields.
    const { dan_id, mappool_id, pool_map_id } = body;
    if (!dan_id || !mappool_id || !pool_map_id) {
      return Response.json({ error: "dan_id, mappool_id, pool_map_id são obrigatórios." }, { status: 400 });
    }
    const rawScore = Number(body.score);
    if (!Number.isFinite(rawScore) || rawScore <= 0) {
      return Response.json({ error: "Score inválido." }, { status: 400 });
    }
    const score = Math.min(Math.floor(rawScore), SCORE_CAP);
    const accuracy = body.accuracy == null || body.accuracy === "" ? null : Number(body.accuracy);
    const fc = !!body.fc;

    // 3. Load the map and enforce its completion gate server-side.
    let map = null;
    try {
      map = await svc.entities.PoolMap.get(pool_map_id);
    } catch (_) {}
    if (!map || String(map.mappool_id) !== String(mappool_id)) {
      return Response.json({ error: "Mapa não encontrado neste pool." }, { status: 404 });
    }
    const rec = { score, accuracy, fc };
    if (!meetsRequirement(rec, map)) {
      return Response.json({ error: "Score abaixo do requisito do mapa." }, { status: 400 });
    }

    // 4. Upsert: one DanScore per (player, pool_map). The identity fields are
    // stamped from the verified osu! profile, never from the request body.
    const payload = {
      dan_id,
      mappool_id,
      pool_map_id,
      beatmap_id: String(map.beatmap_id || ""),
      osu_user_id,
      username,
      avatar_url,
      score,
      accuracy,
      fc,
      enabled: true,
    };

    let existing = null;
    try {
      const rows = await svc.entities.DanScore.filter({
        mappool_id,
        pool_map_id,
        osu_user_id,
      });
      existing = rows && rows[0] ? rows[0] : null;
    } catch (_) {}

    let row;
    if (existing && existing.id) {
      // Only let a player beat their own best — never overwrite a higher score
      // with a lower one via a crafted request.
      if (score < (existing.score ?? 0)) {
        return Response.json({ ok: true, row: existing, kept: true });
      }
      row = await svc.entities.DanScore.update(existing.id, payload);
    } else {
      row = await svc.entities.DanScore.create(payload);
    }

    return Response.json({ ok: true, row });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}