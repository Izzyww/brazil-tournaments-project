import { profileUrlFor, buildAppearanceList, getEdition } from "@/lib/owcEditions";

export default function OwcAppearances({ players }) {
  const list = buildAppearanceList(players);
  if (list.length === 0) return null;

  return (
    <section className="mt-16">
      <h2 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
        Todos os jogadores
      </h2>
      <p className="mt-2 text-muted-foreground">
        Participações em OWCs ordenadas por número de aparições.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((g, i) => {
          const url = profileUrlFor(g.name);
          const editions = g.editions
            .map((id) => getEdition(id))
            .filter(Boolean)
            .sort((a, b) => {
              const ai = parseInt(a.id, 10);
              const bi = parseInt(b.id, 10);
              if (isNaN(ai) || isNaN(bi)) return 0;
              return bi - ai;
            });
          return (
            <a
              key={g.key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3 rounded-2xl border border-border bg-card/50 p-3 backdrop-blur transition-colors hover:bg-card"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary font-mono text-xs font-bold text-muted-foreground">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-heading text-sm font-extrabold">{g.name}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {editions.slice(0, 8).map((e) => (
                    <span
                      key={e.id}
                      className="rounded-full bg-secondary px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground"
                    >
                      {e.label}
                    </span>
                  ))}
                  {editions.length > 8 && (
                    <span className="text-[9px] font-medium text-muted-foreground">
                      +{editions.length - 8}
                    </span>
                  )}
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">
                {g.count}x
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}