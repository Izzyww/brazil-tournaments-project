import { useEffect, useState, useMemo } from "react";
import { Loader2, Lock, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DanRail from "@/components/dans/DanRail";
import DanWorkspace from "@/components/dans/DanWorkspace";
import { useOsuAuth } from "@/lib/osuAuth";
import useRememberedView from "@/components/navigation/useRememberedView";

export default function Dans() {
  const { session } = useOsuAuth();
  const [dans, setDans] = useState(null);
  const [activeDanId, setActiveDanId] = useRememberedView("active-dan", null);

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
    if (!dans || dans.some(d => d.id === activeDanId)) return;
    const firstUnlocked = dans.find(
      (d) => (session?.global_rank ?? 0) > 0 && session.global_rank <= (d.rank_cutoff ?? 0)
    );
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
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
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
          <div className="mt-8 grid gap-6 md:grid-cols-[240px_1fr]">
            <DanRail dans={dans} activeDanId={activeDanId} isUnlocked={isUnlocked} onSelect={setActiveDanId} />
            <div>
              {activeDan ? (
                <DanWorkspace key={activeDan.id} dan={activeDan} unlocked={isUnlocked(activeDan)} session={session} />
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-12 text-center text-sm text-muted-foreground">
                  Selecione um Dan.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}