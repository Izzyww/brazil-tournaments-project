import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import { ArrowRight, Users } from "lucide-react";
import { STANDINGS } from "@/lib/owcEditions";

export default function FeaturedYearCard({ edition, players }) {
  const standing = edition.standing || STANDINGS[edition.id];
  const shown = players.slice(0, 8);
  const more = Math.max(0, players.length - shown.length);

  return (
    <Link
      to={`/history/${edition.id}`}
      className="group relative block overflow-hidden rounded-3xl border border-border bg-card/60 backdrop-blur-md transition-transform duration-300 hover:scale-[1.005]"
    >
      <div className="absolute inset-0">
        {edition.banner ? (
          <Image
            src={edition.banner}
            alt=""
            fittingType="fill"
            className="h-full w-full scale-110 object-cover opacity-40 blur-sm transition-all duration-500 group-hover:opacity-55 group-hover:blur-0"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/20 via-accent/10 to-transparent" />
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/75 to-background/40" />

      <div className="relative z-10 flex flex-col gap-6 p-6 sm:p-10 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Edição em destaque</div>
          <div className="mt-2 font-heading text-6xl font-extrabold leading-none tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] sm:text-7xl">
            {edition.label}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {standing && (
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium backdrop-blur">
                <span className="text-muted-foreground">{standing.stage}</span>
                <span className="font-heading font-bold text-primary">· {standing.standing}</span>
              </div>
            )}
            <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              {players.length} {players.length === 1 ? "jogador" : "jogadores"} no elenco
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start gap-3 md:items-end">
          {shown.length > 0 && (
            <div className="flex -space-x-3">
              {shown.map((p) => (
                <div key={p.id || p.username} className="h-10 w-10 overflow-hidden rounded-full border-2 border-background bg-secondary">
                  {p.avatar_url ? (
                    <Image src={p.avatar_url} alt={p.username} className="h-full w-full object-cover" fittingType="fill" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-heading text-sm font-extrabold text-muted-foreground">
                      {p.username ? p.username.charAt(0).toUpperCase() : "?"}
                    </div>
                  )}
                </div>
              ))}
              {more > 0 && (
                <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-background bg-secondary text-xs font-semibold text-muted-foreground">
                  +{more}
                </div>
              )}
            </div>
          )}
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
            Ver ano <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}