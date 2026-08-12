// Pool recalculation: run the legacy ranking math over a lobby's fetched scores,
// and optionally publish the result into a TryoutYear husk (e.g. "2026" or a test
// tournament) so it shows up publicly on the Results page.
// Admin-only.

import { createClientFromRequest } from "npm:@base44/sdk@0.8.40";
import { getAppToken, getMatch } from "../../shared/osuApi.ts";
import { calculateResults } from "../../shared/ranking.ts";

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin")
      return Response.json({ error: "Admin only" }, { status: 403 });

    const body = await req.json().catch(() => ({}));

    // Pre-fetched scores passed from the client (after the admin reviewed them).
    // maps: [{ id, slot, skillset, weights }]
    // scores: [{ mapId, userId, username, score }]
    if (body.action === "calc") {
      if (!Array.isArray(body.maps) || !Array.isArray(body.scores))
        return Response.json({ error: "maps and scores arrays required" }, { status: 400 });
      const result = calculateResults(body.maps, body.scores);
      return Response.json(result);
    }

    // Pull a match live, map its scores to the pool's maps (by beatmap_id), then calc.
    // mappool_id: which Mappool the maps come from.
    // match_id: osu! multiplayer match id.
    // website_only: when true, warn about players in results not in TryoutSignup.
    if (body.action === "fetch-and-calc") {
      if (!body.mappool_id || !body.match_id)
        return Response.json({ error: "mappool_id and match_id required" }, { status: 400 });

      const maps = await base44.entities.PoolMap.filter({ mappool_id: body.mappool_id });
      if (!maps || !maps.length)
        return Response.json({ error: "No maps found for mappool" }, { status: 400 });

      const token = await getAppToken();
      const match = await getMatch(token, body.match_id);

      // Map beatmap_id -> pool map
      const byBeatmap = {};
      for (const m of maps) byBeatmap[String(m.beatmap_id)] = m;

      const scored = [];
      const unmatched = [];
      for (const sc of match.scores) {
        const poolMap = byBeatmap[String(sc.beatmap_id)];
        if (!poolMap) {
          unmatched.push(sc);
          continue;
        }
        scored.push({
          mapId: poolMap.id,
          userId: sc.user_id,
          username: (match.users.find((u) => u.user_id === String(sc.user_id)) || {}).username || sc.user_id,
          score: sc.score,
          beatmap_id: sc.beatmap_id,
          gameId: sc.gameId,
        });
      }

      // Build ranking math inputs
      const mathMaps = maps.map((m) => ({
        id: m.id,
        slot: m.slot,
        skillset: m.skillset,
        weights: m.weights || (m.skillset ? { [m.skillset]: 1 } : {}),
      }));

      // Optional: warn about unregistered players when this is a website tournament.
      let unregistered = [];
      if (body.website_only) {
        const signups = await base44.entities.TryoutSignup.list();
        const registered = new Set(signups.map((s) => String(s.osu_user_id)));
        const playerIds = new Set(scored.map((s) => String(s.userId)));
        unregistered = [...playerIds].filter((id) => !registered.has(id));
      }

      const result = calculateResults(mathMaps, scored);

      return Response.json({
        match: { name: match.name, end_time: match.end_time, user_count: match.user_count },
        matched: scored.length,
        unmatched_count: unmatched.length,
        unregistered_player_ids: unregistered,
        ranking: result,
      });
    }

    // Publish a computed ranking into a TryoutYear husk so it appears on Results.
    // husk_id: existing TryoutYear id to update, OR
    // year + kind to create a new husk.
    if (body.action === "publish") {
      if (!body.ranking) return Response.json({ error: "ranking payload required" }, { status: 400 });
      const payload = {
        kind: body.kind || "custom",
        available: true,
        data: body.ranking,
        imported_date: new Date().toISOString(),
      };
      let record;
      if (body.husk_id) {
        record = await base44.entities.TryoutYear.update(body.husk_id, payload);
      } else if (body.year) {
        payload.year = parseInt(body.year, 10);
        record = await base44.entities.TryoutYear.create(payload);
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