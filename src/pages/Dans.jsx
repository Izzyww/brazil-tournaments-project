import { useEffect, useState, useMemo } from "react";
import { Loader2, Lock, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DanCard from "@/components/dans/DanCard";
import DanPoolView from "@/components/dans/DanPoolView";
import { useOsuAuth } from "@/lib/osuAuth";

export default function Dans() {
  const { session } = useOsuAuth();
  const [dans, setDans] = useState(null);
  const [pools, setPools] = useState([]);
  const [activeDanId, setActiveDanId] = useState(null);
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

  // When a dan is selected, load its dan-mode pools (released + visible only).
  useEffect(() => {
    if (!activeDanId) {
      setPools([]);
      return;
    }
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

  // Auto-select the first unlocked dan.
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
            <div className="relative flex h-14 w-14 items-center justify-center">
              <span className="absolute inset-0 rounded-full border-2 border-primary/30 animate-pulse-ring" />
              <Lock className="h-6 w-6 text-primary" />
            </div>
            <h2 className="font-heading text-2xl font-extrabold tracking-tight">Nenhum Dan disponível</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Os Dans ainda não foram publicados. Volte em breve para subir de nível.
            </p>
          </div>
        ) : (
          <>
            {/* Tier cards */}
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

            {/* Selected dan detail */}
            {activeDan && (
              <div className="mt-8">
                {!isUnlocked(activeDan) ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
                    <Lock className="h-6 w-6 text-muted-foreground" />
                    <h2 className="font-heading text-xl font-extrabold tracking-tight">Dan #{activeDan.number} bloqueado</h2>
                    <p className="max-w-md text-sm text-muted-foreground">
                      Você precisa de rank global ≤ {(activeDan.rank_cutoff ?? 0).toLocaleString("en-US")} para desbloquear
                      este Dan. Seu rank atual: {session?.global_rank ? `#${session.global_rank.toLocaleString("en-US")}` : "—"}.
                    </p>
                  </div>
                ) : loadingPools ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : pools.length ? (
                  <DanPoolView dan={activeDan} pools={pools} />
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