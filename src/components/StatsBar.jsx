export default function StatsBar({ stats }) {
  return (
    <section id="stats" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-border bg-card/60 p-5 backdrop-blur-md transition-colors hover:border-primary/40"
          >
            <div className="font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {s.value}
            </div>
            <div className="mt-1 text-sm font-medium text-muted-foreground">{s.label}</div>
            {s.sub && <div className="mt-0.5 text-xs text-muted-foreground/70">{s.sub}</div>}
          </div>
        ))}
      </div>
    </section>
  );
}