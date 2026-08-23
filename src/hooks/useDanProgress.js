import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { computeDanProgress, deriveBadges } from "@/lib/danProgress";
import { applyGlobalRequirement } from "@/lib/danRequirements";

// Fetches a player's Dans/pools/maps/scores and returns computed progress +
// earned badges. Shared by the profile's info tab (badges) and Dans tab
// (progress cards) so the data is fetched once.
export function useDanProgress(osuUserId) {
  const [data, setData] = useState({ progress: [], badges: [], loading: true });

  useEffect(() => {
    let cancelled = false;
    if (!osuUserId) {
      setData({ progress: [], badges: [], loading: false });
      return;
    }
    (async () => {
      setData((d) => ({ ...d, loading: true }));
      try {
        const ds = await base44.entities.Dan.list("number", 50);
        const dans = (Array.isArray(ds) ? ds : []).filter((d) => d.published !== false);

        const ps = await base44.entities.Mappool.filter({ dan_mode: true }, "order", 100);
        const pools = (Array.isArray(ps) ? ps : []).filter(
          (p) => p.status === "released" && p.visible === true && dans.some((d) => d.id === p.dan_id)
        );

        const mapEntries = await Promise.all(
          pools.map((p) =>
            base44.entities.PoolMap
              .filter({ mappool_id: p.id }, "order", 300)
              .then((r) => [p.id, Array.isArray(r) ? r : []])
              .catch(() => [p.id, []])
          )
        );
        const poolById = new Map(pools.map((p) => [p.id, p]));
        const maps = Object.fromEntries(mapEntries.map(([pid, ms]) => [pid, applyGlobalRequirement(ms, poolById.get(pid))]));

        const sc = await base44.entities.DanScore
          .filter({ osu_user_id: String(osuUserId) }, "-score", 1000)
          .catch(() => []);
        const scores = Array.isArray(sc) ? sc : [];

        if (cancelled) return;
        const progress = computeDanProgress(dans, pools, maps, scores);
        setData({ progress, badges: deriveBadges(progress), loading: false });
      } catch {
        if (!cancelled) setData({ progress: [], badges: [], loading: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [osuUserId]);

  return data;
}