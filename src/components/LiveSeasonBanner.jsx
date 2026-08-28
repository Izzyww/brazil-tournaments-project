import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowRight } from "lucide-react";

// Home highlight for the live tryout season — gives the current edition real
// space on the landing page instead of being buried under tabs. Renders
// nothing when there is no open season.
export default function LiveSeasonBanner() {
  const [husk, setHusk] = useState(null);
  const [loading, setLoading] = useState(true);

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

  if (loading || !husk) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
      <Link
        to="/tryouts"
        className="group relative flex flex-col gap-4 overflow-hidden rounded-3xl border border-primary/40 bg-primary/5 p-8 transition-colors hover:border-primary/60 hover:bg-primary/10 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-primary" /> Inscrições abertas
          </div>
          <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">Tryouts {husk.year}</h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Veja os inscritos, confira o mappool e garanta seu lugar na seleção brasileira.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform group-hover:scale-105">
          Ver inscritos e se registrar <ArrowRight className="h-4 w-4" />
        </span>
      </Link>
    </section>
  );
}