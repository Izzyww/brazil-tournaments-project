import { useEffect, useMemo, useState } from "react";
import { Loader2, CheckCircle2, Lock } from "lucide-react";
import { base44 } from "@/api/base44Client";

// Reused completion gate (mirrors DanLeaderboard / AdminDanScores). A disabled
// submission never counts.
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

// Site-specific addition to the profile: which Dans this player has completed
// and their total score per skillset pool. Self-contained data fetch.
export default function PlayerDanProgress({ osuUserId }) {
  const [dans, setDans] = useState(null);
  const [pools, setPools] = useState([]);
  const [maps, setMaps] = useState({});
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const ds = await base44.entities.Dan.list("number", 50);
        const danArr = (Array.isArray(ds) ? ds : []).filter((d) => d.published !== false);
        if (cancelled) return;
        setDans(danArr);

        const ps = await base44.entities.Mappool.filter({ dan_mode: true }, "order", 100);
        const poolArr = (Array.isArray(ps) ? ps : []).filter(
          (p) => p.status === "released" && p.visible === true && danArr.some((d) => d.id === p.dan_id)
        );
        if (cancelled) return;
        setPools(poolArr);

        const mapEntries = await Promise.all(
          poolArr.map((p) =>
            base44.entities.PoolMap
              .filter({ mappool_id: p.id }, "order", 300)
              .then((r) => [p.id, Array.isArray(r) ? r : []])
              .catch(() => [p.id, []])
          )
        );
        if (cancelled) return;
        setMaps(Object.fromEntries(mapEntries));

        const sc = await base44.entities.DanScore
          .filter({ osu_user_id: String(osuUserId) }, "-score", 1000)
          .catch(() => []);
        if (cancelled) return;
        setScores(Array.isArray(sc) ? sc : []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [osuUserId]);

  const progress = useMemo(() => {
    if (!dans) return [];
    const bestByMap = new Map();
    for (const s of scores) {
      if (s.enabled === false) continue;
      const prev = bestByMap.get(s.pool_map_id);
      if (!prev || (s.score ?? 0) > (prev.score ?? 0)) bestByMap.set(s.pool_map_id, s);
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
  }, [dans, pools, maps, scores]);

  if (loading)
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  if (!dans || !dans.length)
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        Nenhum Dan publicado.
      </div>
    );

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {progress.map(({ dan, skillsets, completed, totalScore }) => (
        <div
          key={dan.id}
          className={"rounded-xl border p-4 " + (completed ? "border-accent/50 bg-accent/5" : "border-border bg-card/40")}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-bold tracking-tight">{dan.name || `Dan #${dan.number}`}</h3>
            {completed ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-accent">
                <CheckCircle2 className="h-4 w-4" /> Completo
              </span>
            ) : (
              <Lock className="h-4 w-4 text-muted-foreground/50" />
            )}
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            Score total:{" "}
            <span className="font-mono font-semibold text-foreground">{totalScore.toLocaleString("en-US")}</span>
          </div>
          <div className="mt-3 space-y-1.5">
            {skillsets.length === 0 ? (
              <p className="text-xs text-muted-foreground/60">Sem pools publicadas.</p>
            ) : (
              skillsets.map((sk, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{sk.skillset}</span>
                  {sk.done ? (
                    <span className="font-semibold text-accent">✓ completo</span>
                  ) : (
                    <span className="font-mono text-muted-foreground/70">{sk.score.toLocaleString("en-US")}</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}