import { Trophy } from "lucide-react";

const resultColor = (result) => {
  if (/2nd|grand|final/i.test(result || "")) return "text-accent";
  if (/quarter|top 8/i.test(result || "")) return "text-primary";
  return "text-muted-foreground";
};

export default function HistoryTimeline({ years }) {
  if (!years || years.length === 0) {
    return (
      <section id="history" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">Timeline of Conquest</h2>
        <p className="mt-4 text-muted-foreground">Loading tournament history…</p>
      </section>
    );
  }

  const sorted = [...years].sort((a, b) => b.year - a.year);

  return (
    <section id="history" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mb-8">
        <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">Timeline of Conquest</h2>
        <p className="mt-2 text-muted-foreground">Every World Cup, every roster, every run.</p>
      </div>
      <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4">
        {sorted.map((y) => (
          <div
            key={y.id}
            className="w-72 shrink-0 snap-start rounded-2xl border border-border bg-card/60 p-5 backdrop-blur-md transition-colors hover:border-primary/50"
          >
            <div className="flex items-baseline justify-between">
              <span className="font-heading text-4xl font-extrabold tracking-tight">{y.year}</span>
              <span className={`text-sm font-semibold ${resultColor(y.result_label || y.placement)}`}>
                {y.result_label || y.placement}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Trophy className="h-3.5 w-3.5 text-primary" /> {y.placement}
            </div>
            {y.description && (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{y.description}</p>
            )}
            {y.roster && y.roster.length > 0 && (
              <div className="mt-4">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground/70">
                  Roster
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {y.roster.map((p) => (
                    <span
                      key={p}
                      className="rounded-full border border-border bg-secondary px-2 py-0.5 text-xs"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {y.highlight_video_id && (
              <a
                href={`https://www.youtube.com/watch?v=${y.highlight_video_id}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block text-xs font-medium text-primary hover:underline"
              >
                Watch recap →
              </a>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}