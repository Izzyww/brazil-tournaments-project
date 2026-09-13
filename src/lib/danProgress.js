import { isPreferredDanScore } from "@/lib/danRanking";

// Shared Dan-progress math. Used by the player profile (badges + Dans tab) so
// the leaderboard gate logic lives in one place. A disabled submission never
// counts toward completion.
function meets(rec, map) {
  if (!rec || rec.enabled === false) return false;
  const t = map.requirement_type;
  if (!t || t === "none") return rec.score != null;
  if (t === "fc") return !!rec.fc;
  if (t === "min_score") return (rec.score ?? 0) >= (map.min_score ?? 0);
  if (t === "min_score_acc")
    return (rec.score ?? 0) >= (map.min_score ?? 0) && (rec.accuracy ?? 0) >= (map.min_acc ?? 0);
  return true;
}

// Given the player's DanScores, compute per-Dan completion + total score and
// per-skillset (pool) done/score. `maps` is keyed by mappool id.
export function computeDanProgress(dans, pools, maps, scores) {
  const bestByMap = new Map();
  const mapById = new Map(Object.values(maps).flat().map(map => [String(map.id), map]));
  for (const s of scores) {
    if (s.enabled === false) continue;
    const prev = bestByMap.get(s.pool_map_id);
    if (isPreferredDanScore(s, prev, mapById.get(String(s.pool_map_id)))) bestByMap.set(s.pool_map_id, s);
  }
  return dans.map((d) => {
    const dp = pools.filter((p) => p.dan_id === d.id);
    let allDone = dp.length > 0;
    let totalScore = 0;
    const skillsets = dp.map((p) => {
      const ms = maps[p.id] || [];
      const done = ms.length > 0 && ms.every((m) => meets(bestByMap.get(m.id), m));
      if (!done) allDone = false;
      const poolScore = ms.reduce((acc, m) => acc + (bestByMap.get(m.id)?.score || 0), 0);
      totalScore += poolScore;
      return { skillset: p.dan_skillset || p.name || "Pool", done, score: poolScore };
    });
    return { dan: d, skillsets, completed: allDone, totalScore };
  });
}

// Derive Dan badges from progress: one per cleared skillset, plus a "Clear"
// badge for fully completing a Dan (every skillset).
export function deriveBadges(progress) {
  const badges = [];
  for (const { dan, skillsets, completed } of progress) {
    const n = dan.number;
    for (const sk of skillsets) {
      if (sk.done) badges.push({ label: `${sk.skillset} Dan ${n} Complete`, type: "skillset" });
    }
    if (completed) badges.push({ label: `Dan ${n} Clear`, type: "dan" });
  }
  return badges;
}