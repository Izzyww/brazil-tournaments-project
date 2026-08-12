import { buildAppearanceList, profileUrlFor } from "@/lib/owcEditions";
import { Image } from "@/components/ui/image";

export default function OwcAppearances({ players }) {
  const list = buildAppearanceList(players);
  if (list.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
        Todos os jogadores
      </h2>
      <p className="mt-2 text-muted-foreground">
        Participações em OWCs ordenadas por número de aparições.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((g, i) => {
          const url = profileUrlFor(g.name);
          return (
            <a
              key={g.key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3 rounded-xl border border-border bg-card/40 px-2.5 py-2 transition-colors hover:bg-card/80"
            >
              <span className="w-5 shrink-0 text-right font-mono text-xs text-muted-foreground">
                {i + 1}
              </span>
              {g.avatar_url ? (
                <Image
                  src={g.avatar_url}
                  alt={g.name}
                  className="h-9 w-9 shrink-0 rounded-full"
                  fittingType="fill"
                />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary font-heading text-xs font-bold text-muted-foreground">
                  {g.name.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                {g.name}
              </span>
              <span className="shrink-0 font-mono text-sm font-bold text-primary">
                {g.count}x
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}