export default function Highlights({ clips }) {
  if (!clips || clips.length === 0) return null;
  const [main, ...rest] = clips;

  return (
    <section id="highlights" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-5">
        <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">Hall do Ritmo</h2>
        <p className="mt-2 text-muted-foreground">Reviva os melhores momentos do Brasil no palco mundial.</p>
      </div>

      {main && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-border bg-card">
          <div className="aspect-video w-full">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube.com/embed/${main.youtubeId}`}
              title={main.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              frameBorder="0"
            />
          </div>
          <div className="p-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">{main.label}</span>
            <h3 className="mt-1 font-heading text-lg font-bold">{main.title}</h3>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((c) => (
          <div key={c.youtubeId} className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="aspect-video w-full">
              <iframe
                className="h-full w-full"
                src={`https://www.youtube.com/embed/${c.youtubeId}`}
                title={c.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                frameBorder="0"
              />
            </div>
            <div className="p-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-accent">{c.label}</span>
              <h3 className="mt-1 text-sm font-semibold leading-snug">{c.title}</h3>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}