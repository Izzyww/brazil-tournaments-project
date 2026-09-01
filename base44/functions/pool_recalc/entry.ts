// Pool recalculation: run the legacy ranking math over a lobby's fetched scores,
// and optionally publish the result into a TryoutYear husk so it shows up on the
// Results page. Admin-only — verified by the caller's osu! access token.

import { createClientFromRequest } from "npm:@base44/sdk@0.8.40";
import { getMatch } from "../../shared/osuApi.ts";
import { calculateResults } from "../../shared/ranking.ts";

const ADMIN_OSU_IDS = ["15225729"];

async function verifyAdmin(accessToken) {
  if (!accessToken) return null;
  const meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
  });
  if (!meRes.ok) return null;
  const p = await meRes.json();
  if (!ADMIN_OSU_IDS.includes(String(p.id))) return null;
  return p;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));

    const admin = await verifyAdmin(body.access_token);
    if (!admin) return Response.json({ error: "Admin only" }, { status: 401 });

    // Pure ranking calc over reviewed scores (no DB).
    // maps: [{ id, slot, skillset, weights }], scores: [{ mapId, userId, username, score }]
    if (body.action === "calc") {
      if (!Array.isArray(body.maps) || !Array.isArray(body.scores))
        return Response.json({ error: "maps and scores arrays required" }, { status: 400 });
      const result = calculateResults(body.maps, body.scores);
      return Response.json(result);
    }

    // Pull a match live, map its scores to the pool's maps, then calc.
    if (body.action === "fetch-and-calc") {
      if (!body.mappool_id || !body.match_id)
        return Response.json({ error: "mappool_id and match_id required" }, { status: 400 });

      const maps = await svc.entities.PoolMap.filter({ mappool_id: body.mappool_id });
      if (!maps || !maps.length)
        return Response.json({ error: "No maps found for mappool" }, { status: 400 });

      const token = await getAppTokenSafe(svc);
      const match = await getMatch(token, body.match_id);

      const byBeatmap = {};
      for (const m of maps) byBeatmap[String(m.beatmap_id)] = m;

      const scored = [];
      const unmatched = [];
      for (const sc of match.scores) {
        const poolMap = byBeatmap[String(sc.beatmap_id)];
        if (!poolMap) { unmatched.push(sc); continue; }
        scored.push({
          mapId: poolMap.id,
          userId: sc.user_id,
          username: (match.users.find((u) => u.user_id === String(sc.user_id)) || {}).username || sc.user_id,
          score: sc.score,
          beatmap_id: sc.beatmap_id,
          gameId: sc.gameId,
        });
      }

      const mathMaps = maps.map((m) => ({
        id: m.id,
        slot: m.slot,
        skillset: m.skillset,
        weights: m.weights || (m.skillset ? { [m.skillset]: 1 } : {}),
      }));

      // Registrants flagged 4fun (by an admin) or outside the OWC rank range
      // never count toward the ranking — drop their scores before calculating.
      const RANK_CAP = 10000;
      const signups = await svc.entities.TryoutSignup.list();
      const excludedIds = new Set();
      for (const s of (signups || [])) {
        if (!s.osu_user_id) continue;
        const oor = s.global_rank == null || Number(s.global_rank) > RANK_CAP;
        if (s.fourfun || oor) excludedIds.add(String(s.osu_user_id));
      }
      const matchPlayerIds = [...new Set(scored.map((s) => String(s.userId)))];
      const excluded_player_ids = matchPlayerIds.filter((id) => excludedIds.has(id));

      let unregistered = [];
      if (body.website_only) {
        const registered = new Set((signups || []).map((s) => String(s.osu_user_id)));
        unregistered = matchPlayerIds.filter((id) => !registered.has(id));
      }

      const calcScores = scored.filter((s) => !excludedIds.has(String(s.userId)));
      const result = calculateResults(mathMaps, calcScores);

      return Response.json({
        match: { name: match.name, end_time: match.end_time, user_count: match.user_count },
        matched: scored.length,
        unmatched_count: unmatched.length,
        unregistered_player_ids: unregistered,
        excluded_player_ids,
        ranking: result,
      });
    }

    // Publish a computed ranking into a TryoutYear husk.
    if (body.action === "publish") {
      if (!body.ranking) return Response.json({ error: "ranking payload required" }, { status: 400 });
      // Non-website pools can't be published to the public site (admin-only results).
      if (body.mappool_id) {
        try {
          const pool = await svc.entities.Mappool.get(body.mappool_id);
          if (pool && pool.website_tournament === false) {
            return Response.json({ error: "Este pool não é de um torneio do site — não pode ser publicado." }, { status: 400 });
          }
        } catch (_) {}
      }
      const payload = {
        kind: body.kind || "custom",
        available: true,
        data: body.ranking,
        imported_date: new Date().toISOString(),
      };
      let record;
      if (body.husk_id) {
        record = await svc.entities.TryoutYear.update(body.husk_id, payload);
      } else if (body.year) {
        payload.year = parseInt(body.year, 10);
        record = await svc.entities.TryoutYear.create(payload);
      } else {
        return Response.json({ error: "husk_id or year required to publish" }, { status: 400 });
      }
      return Response.json({ ok: true, husk: record });
    }

    return Response.json({ error: "Unknown action (calc|fetch-and-calc|publish)" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

async function getAppTokenSafe(svc) {
  const { getAppToken } = await import("../../shared/osuApi.ts");
  return getAppToken(svc);
}