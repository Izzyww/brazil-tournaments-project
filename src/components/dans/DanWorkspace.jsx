import { useEffect, useState, useCallback, useMemo } from "react";
import { Loader2, Lock, Map, BarChart2, Send, BookOpen, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { getPoolConfig } from "@/lib/poolDefaults";
import { applyGlobalRequirement } from "@/lib/danRequirements";
import DanMapList from "./DanMapList";
import DanScoreSubmit from "./DanScoreSubmit";
import DanLeaderboard from "./DanLeaderboard";

const TABS = [
  { id: "mappool", label: "Mappool", icon: Map },
  { id: "submit", label: "Submeter scores", icon: Send },
  { id: "leaderboard", label: "Leaderboard", icon: BarChart2 },
];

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

// The right pane of the Dans page: a single Dan's skillset pool with three
// tabs (Mappool / Submeter scores / Leaderboard). Maps + scores are loaded
// once per pool and shared across all three tabs — previously the pool view
// and the leaderboard tab each fetched them independently.
export default function DanWorkspace({ dan, unlocked, session }) {
  const [pools, setPools] = useState([]);
  const [activePoolId, setActivePoolId] = useState(null);
  const [maps, setMaps] = useState([]);
  const [scores, setScores] = useState([]);
  const [loadingPools, setLoadingPools] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [tab, setTab] = useState("mappool");

  useEffect(() => {
    setLoadingPools(true);
    base44.entities.Mappool
      .filter({ dan_mode: true, dan_id: dan.id }, "order", 50)
      .then((res) => {
        const all = Array.isArray(res) ? res : res?.items || [];
        const vis = all
          .filter((p) => p.status === "released" && p.visible === true)
          .sort((a, b) => (a.pool_number || 0) - (b.pool_number || 0) || (a.order || 0) - (b.order || 0));
        setPools(vis);
        setActivePoolId(vis[0]?.id ?? null);
      })
      .catch(() => { setPools([]); setActivePoolId(null); })
      .finally(() => setLoadingPools(false));
  }, [dan.id]);

  const loadScores = useCallback(async () => {
    if (!activePoolId) { setScores([]); return; }
    try {
      const res = await base44.entities.DanScore.filter({ mappool_id: activePoolId }, "-score", 500);
      setScores(Array.isArray(res) ? res : res?.items || []);
    } catch { setScores([]); }
  }, [activePoolId]);

  useEffect(() => {
    if (!activePoolId) { setMaps([]); setScores([]); return; }
    setLoadingData(true);
    Promise.all([
      base44.entities.PoolMap
        .filter({ mappool_id: activePoolId }, "order", 300)
        .then((r) => (Array.isArray(r) ? r : r?.items || []))
        .catch(() => []),
      loadScores(),
    ])
      .then(([m]) => setMaps(m))
      .finally(() => setLoadingData(false));
  }, [activePoolId, loadScores]);

  const activePool = pools.find((p) => p.id === activePoolId);
  const config = activePool ? getPoolConfig(activePool) : null;
  const assembly = useMemo(
    () => applyGlobalRequirement(maps.filter((m) => m.slot).sort(bySlot(config)), activePool),
    [maps, config, activePool]
  );

  const myScores = useMemo(() => {
    const out = {};
    if (session?.osu_user_id) {
      for (const s of scores) {
        if (String(s.osu_user_id) === String(session.osu_user_id)) out[s.pool_map_id] = s;
      }
    }
    return out;
  }, [scores, session?.osu_user_id]);

  if (!unlocked) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
        <Lock className="h-6 w-6 text-muted-foreground" />
        <h2 className="font-heading text-xl font-extrabold tracking-tight">Dan #{dan.number} bloqueado</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Você precisa de rank global ≤ {(dan.rank_cutoff ?? 0).toLocaleString("en-US")} para desbloquear este Dan.
          Seu rank atual: {session?.global_rank ? `#${session.global_rank.toLocaleString("en-US")}` : "—"}.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Dan header */}
      <div className="flex items-center gap-4 rounded-xl border border-border bg-card/40 p-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary font-heading text-2xl font-extrabold text-primary-foreground">
          {dan.number}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-xl font-extrabold tracking-tight">{dan.name || `Dan #${dan.number}`}</h2>
          <p className="text-xs text-muted-foreground">
            Rank ≤ {(dan.rank_cutoff ?? 0).toLocaleString("en-US")}
            {session?.global_rank ? ` · você é #${session.global_rank.toLocaleString("en-US")}` : ""}
          </p>
        </div>
        <Link
          to="/dans-math"
          className="hidden items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground sm:inline-flex"
        >
          <BookOpen className="h-3.5 w-3.5" /> Como funciona? <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {loadingPools ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : !pools.length ? (
        <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-12 text-center text-sm text-muted-foreground">
          Este Dan ainda não tem pools publicados.
        </div>
      ) : (
        <>
          {/* Skillset pills (pool selector) */}
          {pools.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {pools.map((p) => {
                const on = p.id === activePoolId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePoolId(p.id)}
                    className={[
                      "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground",
                    ].join(" ")}
                  >
                    {p.dan_skillset || p.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Tab bar */}
          <div className="flex items-center gap-1 border-b border-border">
            {TABS.map((t) => {
              const Icon = t.icon;
              const on = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={[
                    "flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
                    on ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                  ].join(" ")}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Tab content */}
          <div className="mt-4">
            {loadingData ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : assembly.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-12 text-center text-sm text-muted-foreground">
                Este skillset ainda não tem mapas montados.
              </div>
            ) : tab === "mappool" ? (
              <DanMapList maps={assembly} />
            ) : tab === "submit" ? (
              session?.osu_user_id ? (
                <DanScoreSubmit dan={dan} pool={activePool} maps={assembly} myScores={myScores} onSaved={loadScores} />
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-12 text-center text-sm text-muted-foreground">
                  Entre com sua conta osu! para submeter scores.
                </div>
              )
            ) : (
              <DanLeaderboard maps={assembly} scores={scores} />
            )}
          </div>
        </>
      )}
    </div>
  );
}