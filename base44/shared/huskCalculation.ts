import { calculateResults } from "./ranking.ts";

// Store reviewed calculation inputs alongside the results, so subsequent lobbies
// can be merged and recalculated with the same formula instead of overwriting them.
export function buildHuskCalculation(previous, incoming, pools) {
  const fail = (message) => { throw Object.assign(new Error(message), { status: 400 }); };
  const { maps, scores, matches } = incoming || {};
  if (!Array.isArray(maps) || !maps.length || maps.length > 500 ||
      !Array.isArray(scores) || !scores.length || scores.length > 50000 ||
      !Array.isArray(matches) || !matches.length || matches.length > 200) fail("Cálculo inválido ou muito grande.");
  const poolIds = new Set(pools.map(p => p.id));
  const mapIds = new Set(maps.map(m => m.id));
  const matchIds = new Set(matches.map(String));
  if (mapIds.size !== maps.length || matches.some(id => !/^\d+$/.test(String(id)))) fail("Mapas ou lobbies inválidos.");
  for (const m of maps) {
    if (!m.id || (m.mappool_id && !poolIds.has(m.mappool_id)) || !m.weights || typeof m.weights !== "object" ||
        Object.values(m.weights).some(w => typeof w !== "number" || !Number.isFinite(w))) fail("Mapa ou pesos inválidos.");
  }
  for (const s of scores) {
    if (!mapIds.has(s.mapId) || !matchIds.has(String(s.matchId)) || !s.userId || !s.id ||
        typeof s.score !== "number" || !Number.isFinite(s.score) || s.score < 0) fail("Pontuação inválida.");
  }
  const old = previous?.calculation;
  const allPools = [...new Map([...(old?.pools || []), ...pools].map(p => [p.id, p])).values()];
  // Replace only the selected pools' contribution for resubmitted matches.
  const oldMaps = new Map((old?.maps || []).map(m => [m.id, m]));
  const keptScores = (old?.scores || []).filter(s => !matchIds.has(String(s.matchId)) ||
    (!mapIds.has(s.mapId) && !poolIds.has(oldMaps.get(s.mapId)?.mappool_id) && !String(s.mapId).startsWith("extra_")));
  const allScores = [...new Map([...keptScores, ...scores].map(s => [`${s.mapId}:${s.id}`, s])).values()];
  const allMaps = [...new Map([...(old?.maps || []), ...maps].map(m => [m.id, m])).values()];
  const allMatches = [...new Set([...(old?.matches || []), ...matches].map(String))];
  if (allScores.length > 50000 || allMaps.length > 500 || allMatches.length > 200) fail("O husk atingiu o limite de dados do cálculo.");
  const result = calculateResults(allMaps, allScores);
  return {
    ...result,
    maps: result.maps.map(m => ({ ...allMaps.find(source => source.id === m.id), ...m })),
    pool_name: allPools.map(p => p.name).join(" + "),
    matches: allMatches,
    generated_at: new Date().toISOString(),
    calculation: { maps: allMaps, scores: allScores, matches: allMatches, pools: allPools },
  };
}