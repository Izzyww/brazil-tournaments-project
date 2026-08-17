import { Loader2, CheckCircle2, Lock } from "lucide-react";

// Presentational Dans-tab grid. Data (progress) is computed by the shared
// useDanProgress hook and passed in from the profile page.
export default function PlayerDanProgress({ progress, loading }) {
  if (loading)
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  if (!progress || !progress.length)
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