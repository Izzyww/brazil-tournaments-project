import { useEffect, useState } from "react";
import { Loader2, Trophy } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getPoolConfig } from "@/lib/poolDefaults";
import DanMapList from "./DanMapList";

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
// showing that pool's assembled maps with their completion gates.
export default function DanPoolView({ dan, pools }) {
  const [activePoolId, setActivePoolId] = useState(null);
  const [maps, setMaps] = useState([]);
  const [loading, setLoading] = useState(false);

  // Sort pools by skillset order then pool_number; default to first.
  useEffect(() => {
    if (!pools.length) {
      setActivePoolId(null);
      return;
    }
    if (!pools.find((p) => p.id === activePoolId)) {
      setActivePoolId(pools[0].id);
    }
  }, [pools, activePoolId]);

  useEffect(() => {
    if (!activePoolId) {
      setMaps([]);
      return;
    }
    setLoading(true);
    base44.entities.PoolMap
      .filter({ mappool_id: activePoolId }, "order", 300)
      .then((res) => setMaps(Array.isArray(res) ? res : res?.items || []))
      .catch(() => setMaps([]))
      .finally(() => setLoading(false));
  }, [activePoolId]);

  const activePool = pools.find((p) => p.id === activePoolId);
  const config = activePool ? getPoolConfig(activePool) : null;
  const assembly = maps.filter((m) => m.slot).sort(bySlot(config));

  return (
    <div className="space-y-5">
      {/* Skillset tabs */}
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
        <DanMapList maps={assembly} />
      )}

      {/* Leaderboard placeholder — populated once score submission lands */}
      <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-10 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
          <Trophy className="h-5 w-5 text-primary" />
        </div>
        <h3 className="font-heading text-lg font-bold">Leaderboard em breve</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          A submissão de scores e o ranking de quem completou o Dan #{dan?.number} chegam em seguida.
        </p>
      </div>
    </div>
  );
}