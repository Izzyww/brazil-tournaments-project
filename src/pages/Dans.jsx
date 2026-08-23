import { useEffect, useState, useMemo } from "react";
import { Loader2, Lock, Sparkles, ChevronRight, BarChart2, Map, BookOpen } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DanCard from "@/components/dans/DanCard";
import DanPoolView from "@/components/dans/DanPoolView";
import DanLeaderboard from "@/components/dans/DanLeaderboard";
import { applyGlobalRequirement } from "@/lib/danRequirements";
import { useOsuAuth } from "@/lib/osuAuth";

const TABS = [
  { id: "mappool", label: "Mappool", icon: Map },
  { id: "leaderboard", label: "Leaderboards", icon: BarChart2 },
];

export default function Dans() {
  const { session } = useOsuAuth();
  const [dans, setDans] = useState(null);
  const [pools, setPools] = useState([]);
  const [activeDanId, setActiveDanId] = useState(null);
  const [activeTab, setActiveTab] = useState("mappool");
  const [loadingPools, setLoadingPools] = useState(false);

  useEffect(() => {
    base44.entities.Dan
      .list("number", 50)
      .then((res) => {
        const all = Array.isArray(res) ? res : res?.items || [];
        setDans(all.filter((d) => d.published !== false));
      })
      .catch(() => setDans([]));
  }, []);

  useEffect(() => {
    if (!activeDanId) { setPools([]); return; }
    setLoadingPools(true);
    base44.entities.Mappool
      .filter({ dan_mode: true, dan_id: activeDanId }, "order", 50)
      .then((res) => {
        const all = Array.isArray(res) ? res : res?.items || [];
        setPools(
          all
            .filter((p) => p.status === "released" && p.visible === true)
            .sort((a, b) => (a.pool_number || 0) - (b.pool_number || 0) || (a.order || 0) - (b.order || 0))
        );
      })
      .catch(() => setPools([]))
      .finally(() => setLoadingPools(false));
  }, [activeDanId]);

  useEffect(() => {
    if (!dans || activeDanId) return;
    const firstUnlocked = dans.find((d) => (session?.global_rank ?? 0) > 0 && session.global_rank <= (d.rank_cutoff ?? 0));
    setActiveDanId((firstUnlocked || dans[0])?.id ?? null);
  }, [dans, activeDanId, session]);

  const activeDan = useMemo(() => (dans || []).find((d) => d.id === activeDanId) || null, [dans, activeDanId]);

  const isUnlocked = (d) => {
    if (!session?.global_rank || session.global_rank <= 0) return false;
    return session.global_rank <= (d.rank_cutoff ?? 0);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-7 w-7 text-primary" />
          <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Dans</h1>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {dans === null
            ? "Carregando dans…"
            : dans.length
            ? "Cursos em níveis — desbloqueie cada Dan pelo seu rank global e complete os mapas."
            : "Nenhum Dan publicado ainda."}
        </p>

        {dans === null ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : !dans.length ? (
          <div className="mt-12 flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-20 text-center">
            <Lock className="h-6 w-6 text-primary" />
            <h2 className="font-heading text-2xl font-extrabold tracking-tight">Nenhum Dan disponível</h2>
            <p className="max-w-md text-sm text-muted-foreground">Os Dans ainda não foram publicados. Volte em breve para subir de nível.</p>
          </div>
        ) : (
          <>
            {/* Dan selector grid */}
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {dans.map((d) => (
                <DanCard
                  key={d.id}
                  dan={d}
                  active={d.id === activeDanId}
                  unlocked={isUnlocked(d)}
                  onSelect={() => setActiveDanId(d.id)}
                />
              ))}
            </div>

            {/* Detail area */}
            {activeDan && (
              <div className="mt-8">
                {!isUnlocked(activeDan) ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
                    <Lock className="h-6 w-6 text-muted-foreground" />
                    <h2 className="font-heading text-xl font-extrabold tracking-tight">Dan #{activeDan.number} bloqueado</h2>
                    <p className="max-w-md text-sm text-muted-foreground">
                      Você precisa de rank global ≤ {(activeDan.rank_cutoff ?? 0).toLocaleString("en-US")} para desbloquear este Dan.
                      Seu rank atual: {session?.global_rank ? `#${session.global_rank.toLocaleString("en-US")}` : "—"}.
                    </p>
                  </div>
                ) : loadingPools ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : pools.length ? (
                  <>
                    {/* Tab bar */}
                    <div className="flex items-center gap-1 border-b border-border pb-0">
                      {TABS.map((t) => {
                        const Icon = t.icon;
                        const on = activeTab === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setActiveTab(t.id)}
                            className={[
                              "flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
                              on
                                ? "border-primary text-foreground"
                                : "border-transparent text-muted-foreground hover:text-foreground",
                            ].join(" ")}
                          >
                            <Icon className="h-4 w-4" />
                            {t.label}
                          </button>
                        );
                      })}
                      {/* "Como funciona?" link as a tab */}
                      <Link
                        to="/dans-math"
                        className="ml-auto flex items-center gap-1 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <BookOpen className="h-4 w-4" />
                        Como funciona?
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    <div className="mt-6">
                      {activeTab === "mappool" && (
                        <DanPoolView dan={activeDan} pools={pools} />
                      )}
                      {activeTab === "leaderboard" && (
                        <DanLeaderboardTab dan={activeDan} pools={pools} />
                      )}
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-12 text-center text-sm text-muted-foreground">
                    Este Dan ainda não tem pools publicados.
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

// Leaderboard tab: pick a skillset, show its leaderboard
function DanLeaderboardTab({ dan, pools }) {
  const [activePoolId, setActivePoolId] = useState(pools[0]?.id ?? null);
  const [maps, setMaps] = useState([]);
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!pools.find((p) => p.id === activePoolId)) setActivePoolId(pools[0]?.id ?? null);
  }, [pools]);

  useEffect(() => {
    if (!activePoolId) { setMaps([]); setScores([]); return; }
    setLoading(true);
    Promise.all([
      base44.entities.PoolMap.filter({ mappool_id: activePoolId }, "order", 300)
        .then((r) => (Array.isArray(r) ? r : r?.items || []))
        .catch(() => []),
      base44.entities.DanScore.filter({ mappool_id: activePoolId }, "-score", 500)
        .then((r) => (Array.isArray(r) ? r : r?.items || []))
        .catch(() => []),
    ])
      .then(([m, s]) => {
        const ap = pools.find((p) => p.id === activePoolId);
        setMaps(applyGlobalRequirement(m.filter((x) => x.slot), ap));
        setScores(s);
      })
      .finally(() => setLoading(false));
  }, [activePoolId]);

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
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <DanLeaderboard maps={maps} scores={scores} />
      )}
    </div>
  );
}