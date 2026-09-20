// Pool recalculation: run the legacy ranking math over a lobby's fetched scores,
// and optionally publish the result into a TryoutYear husk so it shows up on the
// Results page. Admin-only — verified by the caller's osu! access token.

import { createClientFromRequest } from "npm:@base44/sdk@0.8.40";
// Bundle shared osu! transport revision 2026-09-12.5: strict rolling 30/minute, global cooldown.
import { getMatch } from "../../shared/osuApi.ts";
import { calculateResults } from "../../shared/ranking.ts";
import { buildHuskCalculation } from "../../shared/huskCalculation.ts";

import { ADMIN_OSU_IDS, osuMe, sessionToken } from "../../shared/staff.ts";

async function verifyAdmin(accessToken, svc) {
  const p = await osuMe(accessToken, svc);
  return p && ADMIN_OSU_IDS.includes(String(p.id)) ? p : null;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));

    const admin = await verifyAdmin(sessionToken(req, body), svc);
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
      const match = await getMatch(token, body.match_id, svc);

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

    // Transfer reviewed inputs into a draft husk; publishing remains a separate action.
    if (body.action === "send-to-husk") {
      const ids = [...new Set(body.mappool_ids || [])];
      if (!ids.length || ids.length > 50) return Response.json({ error: "Selecione os mappools." }, { status: 400 });
      const pools = await Promise.all(ids.map(id => svc.entities.Mappool.get(id)));
      if (pools.some(p => !p || p.website_tournament === false)) {
        return Response.json({ error: "Somente pools de torneios do site podem ser enviados." }, { status: 400 });
      }
      let existing = null;
      const year = Number(body.year);
      if (body.husk_id) {
        existing = await svc.entities.TryoutYear.get(body.husk_id);
        if (!existing) return Response.json({ error: "Husk não encontrado." }, { status: 404 });
      } else {
        if (!Number.isInteger(year) || year < 2007 || year > 2100) return Response.json({ error: "Informe um ano válido." }, { status: 400 });
        const duplicates = await svc.entities.TryoutYear.filter({ year }, "-created_date", 1);
        if (duplicates.length) return Response.json({ error: "Já existe um husk para este ano. Selecione-o como destino." }, { status: 409 });
      }
      if (existing?.available && !existing.data?.calculation && body.replace_existing !== true) {
        return Response.json({ error: "Confirme a substituição dos resultados antigos deste husk." }, { status: 409 });
      }
      const data = buildHuskCalculation(existing?.data, body.calculation, pools.map(p => ({ id: p.id, name: p.name })));
      const payload = { kind: "custom", available: true, published: false, data, imported_date: new Date().toISOString() };
      const record = existing
        ? await svc.entities.TryoutYear.update(existing.id, payload)
        : await svc.entities.TryoutYear.create({ ...payload, year, open: false });
      return Response.json({ ok: true, husk: { id: record.id, year: record.year } });
    }

    return Response.json({ error: "Unknown action (calc|fetch-and-calc|send-to-husk)" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: error.status === 400 ? 400 : error.status === 503 ? 503 : 500 });
  }
}

async function getAppTokenSafe(svc) {
  const { getAppToken } = await import("../../shared/osuApi.ts");
  return getAppToken(svc);
}