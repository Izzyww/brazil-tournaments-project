import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TryoutStatusCard from "@/components/tryouts/TryoutStatusCard";
import TryoutRegistrants from "@/components/results/TryoutRegistrants";
import { base44 } from "@/api/base44Client";
import { useSiteSettings } from "@/lib/siteSettings";
import { BookOpen, Calendar, Layers, ArrowRight, Users, Lock } from "lucide-react";

// The live tryout season hub: registration status, registered players, and
// season info — separate from the historical results archive at /results.
export default function Tryouts() {
  const [husk, setHusk] = useState(null);
  const [loading, setLoading] = useState(true);
  const { tryoutsClosed } = useSiteSettings();

  useEffect(() => {
    base44.entities.TryoutYear
      .list("-year", 100)
      .then((d) => {
        const list = Array.isArray(d) ? d : d?.items || [];
        setHusk(list.find((h) => h.open) || null);
      })
      .catch(() => setHusk(null))
      .finally(() => setLoading(false));
  }, []);

  const open = !!husk && !tryoutsClosed;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-24 sm:px-6">
        {loading ? (
          <div className="flex justify-center py-24">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
          </div>
        ) : !husk ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border p-16 text-center">
            <h1 className="font-heading text-3xl font-extrabold tracking-tight">Temporada encerrada</h1>
            <p className="max-w-md text-sm text-muted-foreground">
              Não há inscrições abertas no momento. Confira os resultados das edições anteriores.
            </p>
            <Link
              to="/results"
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Ver arquivo de resultados <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            {open ? (
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-primary" /> Inscrições abertas
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                <Lock className="h-3.5 w-3.5" /> Inscrições encerradas
              </div>
            )}
            <h1 className="mt-2 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Tryouts {husk.year}</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              Inscrições da seleção brasileira. Confira se você já está registrado, veja os inscritos e o mappool da temporada.
            </p>

            <div className="mt-6">
              <TryoutStatusCard />
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <Link
                to="/mappool"
                className="group flex items-center gap-3 rounded-xl border border-border bg-card/60 p-4 transition-colors hover:border-primary/40 hover:bg-card"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary">
                  <Layers className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Mappool</div>
                  <div className="truncate text-xs text-muted-foreground">Mapas da temporada</div>
                </div>
              </Link>
              <Link
                to="/schedule"
                className="group flex items-center gap-3 rounded-xl border border-border bg-card/60 p-4 transition-colors hover:border-primary/40 hover:bg-card"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Agendar</div>
                  <div className="truncate text-xs text-muted-foreground">Lobbies e horários</div>
                </div>
              </Link>
              <Link
                to="/tryouts-math"
                className="group flex items-center gap-3 rounded-xl border border-border bg-card/60 p-4 transition-colors hover:border-primary/40 hover:bg-card"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary">
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Como funciona?</div>
                  <div className="truncate text-xs text-muted-foreground">Formato e regras</div>
                </div>
              </Link>
            </div>

            <section className="mt-10">
              <div className="mb-4 flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <h2 className="font-heading text-xl font-extrabold tracking-tight">Inscritos — Tryouts {husk.year}</h2>
              </div>
              <TryoutRegistrants />
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}