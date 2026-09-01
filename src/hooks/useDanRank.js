import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { computePoolRanking, computeCrossDanScore, computeModRankings, MIN_MAPS } from "@/lib/danRanking";
import { applyGlobalRequirement } from "@/lib/danRequirements";

// Computes a player's global cross-Dan rank across all published Dan pools.
// For each dan pool we run the acc-weighted pool ranking (players who played
// at least MIN_MAPS maps appear), then aggregate each player's completed
// skillsets (a skillset counts as completed at 10 maps) through
// computeCrossDanScore (exponential breadth + quality) and rank everyone.
// Also returns the per-pool leaderboards for the skillset dropdown.
export function useDanRank(osuUserId) {
  const [data, setData] = useState({
    rank: null,
    total: 0,
    score: 0,
    breadth: 0,
    pools: [],
    mods: [],
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    if (!osuUserId) {
      setData({ rank: null, total: 0, score: 0, breadth: 0, pools: [], mods: [], loading: false });
      return;
    }
    (async () => {
      setData((d) => ({ ...d, loading: true }));
      try {
        const ds = await base44.entities.Dan.list("number", 50);
        const dans = (Array.isArray(ds) ? ds : []).filter((d) => d.published !== false);
        const danById = new Map(dans.map((d) => [d.id, d]));

        const ps = await base44.entities.Mappool.filter({ dan_mode: true }, "order", 100);
        const pools = (Array.isArray(ps) ? ps : []).filter(
          (p) =>
            p.status === "released" &&
            p.visible === true &&
            danById.has(p.dan_id)
        );

        const perPool = await Promise.all(
          pools.map(async (p) => {
            const [mr, sr] = await Promise.all([
              base44.entities.PoolMap
                .filter({ mappool_id: p.id }, "order", 300)
                .then((r) => (Array.isArray(r) ? r : []))
                .catch(() => []),
              base44.entities.DanScore
                .filter({ mappool_id: p.id }, "-score", 1000)
                .then((r) => (Array.isArray(r) ? r : []))
                .catch(() => []),
            ]);
            const maps = applyGlobalRequirement(mr.filter((m) => m.slot), p);
            const { rows } = computePoolRanking(maps, sr);
            return { pool: p, dan: danById.get(p.dan_id), maps, scores: sr, rows };
          })
        );

        const allMaps = perPool.flatMap((pp) => pp.maps);
        const allScores = perPool.flatMap((pp) => pp.scores);
        const mods = computeModRankings(allMaps, allScores);

        // Aggregate completed skillsets per player across all dan pools.
        // A skillset counts as completed once you've played at least MIN_MAPS
        // (10) of its maps — the same floor as the per-pool leaderboard — so
        // you earn a Dan Rank without clearing every map.
        const byPlayer = new Map();
        for (const pp of perPool) {
          for (const row of pp.rows) {
            if (row.played < MIN_MAPS) continue;
            const key = String(row.osu_user_id);
            if (!byPlayer.has(key)) {
              byPlayer.set(key, {
                osu_user_id: key,
                username: row.username,
                avatar_url: row.avatar_url,
                skillsets: [],
              });
            }
            byPlayer.get(key).skillsets.push({
              score: row.points,
              maxScore: row.maxPoints,
              completed: true,
            });
          }
        }

        const ranked = [];
        for (const p of byPlayer.values()) {
          ranked.push({ ...p, score: computeCrossDanScore(p.skillsets) });
        }
        ranked.sort((a, b) => b.score - a.score);
        ranked.forEach((p, i) => {
          p.rank = i + 1;
        });

        const me = ranked.find(
          (p) => String(p.osu_user_id) === String(osuUserId)
        );

        if (cancelled) return;
        setData({
          rank: me ? me.rank : null,
          total: ranked.length,
          score: me ? me.score : 0,
          breadth: me ? me.skillsets.length : 0,
          pools: perPool,
          mods,
          loading: false,
        });
      } catch {
        if (!cancelled)
          setData({ rank: null, total: 0, score: 0, breadth: 0, pools: [], mods: [], loading: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [osuUserId]);

  return data;
}