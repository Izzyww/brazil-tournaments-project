import { useEffect, useState, useCallback } from "react";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { getPoolConfig } from "@/lib/poolDefaults";
import DanMapList from "./DanMapList";
import DanScoreSubmit from "./DanScoreSubmit";
import DanLeaderboard from "./DanLeaderboard";

function bySlot(config) {
  const order = (config?.skillsets || []).reduce((acc, s, i) => {
    acc[s.id] = i;
    return acc;
  }, {});
  return (a, b) => {
    const ai = order[a.skillset] ?? 99;
    const bi = order[b.skillset] ?? 99;
    if (ai !== bi) return ai - bi;
    const an = parseInt(String(a.slot).replace(/\D/g, ""), 10) || 0;
    const bn = parseInt(String(b.slot).replace(/\D/g, ""), 10) || 0;
    return an - bn;
  };
}

// The inner view for a selected Dan: skillset tabs (one per dan pool), each
// showing that pool's assembled maps, a per-map score submission form, and a
// leaderboard aggregating all submissions for the pool.
export default function DanPoolView({ dan, pools }) {
  const { session } = useOsuAuth();
  const [activePoolId, setActivePoolId] = useState(null);
  const [maps, setMaps] = useState([]);
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!pools.length) {
      setActivePoolId(null);
      return;
    }
    if (!pools.find((p) => p.id === activePoolId)) setActivePoolId(pools[0].id);
  }, [pools, activePoolId]);

  const loadScores = useCallback(async () => {
    if (!activePoolId) {
      setScores([]);
      return;
    }
    try {
      const res = await base44.entities.DanScore.filter({ mappool_id: activePoolId }, "-score", 500);
      setScores(Array.isArray(res) ? res : res?.items || []);
    } catch {
      setScores([]);
    }
  }, [activePoolId]);

  useEffect(() => {
    if (!activePoolId) {
      setMaps([]);
      setScores([]);
      return;
    }
    setLoading(true);
    Promise.all([
      base44.entities.PoolMap
        .filter({ mappool_id: activePoolId }, "order", 300)
        .then((res) => (Array.isArray(res) ? res : res?.items || []))
        .catch(() => []),
      loadScores(),
    ])
      .then(([m]) => setMaps(m))
      .finally(() => setLoading(false));
  }, [activePoolId, loadScores]);

  const activePool = pools.find((p) => p.id === activePoolId);
  const config = activePool ? getPoolConfig(activePool) : null;
  const assembly = maps.filter((m) => m.slot).sort(bySlot(config));

  // Current user's existing submissions, indexed by pool_map_id.
  const myScores = {};
  if (session?.osu_user_id) {
    for (const s of scores) {
      if (String(s.osu_user_id) === String(session.osu_user_id)) myScores[s.pool_map_id] = s;
    }
  }

  return (
    <div className="space-y-5">
      {pools.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {pools.map((p) => {
            const on = p.id === activePoolId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePoolId(p.id)}
                className={
                  "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors " +
                  (on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground")
                }
              >
                {p.dan_skillset || p.name}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <DanMapList maps={assembly} />
          {session?.osu_user_id && assembly.length > 0 && (
            <DanScoreSubmit dan={dan} pool={activePool} maps={assembly} myScores={myScores} onSaved={loadScores} />
          )}
          <DanLeaderboard maps={assembly} scores={scores} />
        </>
      )}
    </div>
  );
}