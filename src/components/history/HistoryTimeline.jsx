import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import { Trophy, ArrowRight } from "lucide-react";
import { STANDINGS } from "@/lib/owcEditions";

export default function HistoryTimeline({ editions, playersByEdition, standings }) {
  const map = standings || STANDINGS;
  if (!editions || editions.length === 0) {
    return <p className="text-muted-foreground">Carregando linha do tempo…</p>;
  }

  return (
    <div className="relative">
      <div className="absolute bottom-2 left-[7px] top-2 w-px bg-border sm:left-[13px]" />
      <div className="space-y-3">
        {editions.map((ed) => {
          const standing = map[ed.id];
          const roster = playersByEdition[ed.id] || [];
          const chips = roster.slice(0, 6);
          const more = roster.length - chips.length;
          return (
            <Link key={ed.id} to={`/history/${ed.id}`} className="group relative block pl-8 sm:pl-10">
              <span className="absolute left-0 top-6 flex h-[15px] w-[15px] items-center justify-center sm:left-[3px] sm:h-[21px] sm:w-[21px]">
                <span className="relative h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-background sm:h-3 sm:w-3">
                  <span className="absolute inset-0 animate-pulse-ring rounded-full bg-primary/40" />
                </span>
              </span>

              <div className="rounded-2xl border border-border bg-card/60 p-3 backdrop-blur-md transition-colors hover:border-primary/50 sm:p-4">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary sm:h-16 sm:w-24">
                    {ed.banner ? (
                      <Image src={ed.banner} alt="" fittingType="fill" className="h-full w-full object-cover opacity-70" />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-primary/20 to-transparent" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-heading text-3xl font-extrabold leading-none tracking-tight sm:text-4xl">{ed.label}</span>
                      {standing && <span className="shrink-0 text-sm font-bold text-primary">{standing.standing}</span>}
                    </div>
                    {standing && (
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Trophy className="h-3.5 w-3.5 text-primary" /> {standing.stage}
                      </div>
                    )}
                  </div>
                </div>

                {chips.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {chips.map((p) => (
                      <span key={p.id || p.username} className="rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs">
                        {p.username}
                      </span>
                    ))}
                    {more > 0 && (
                      <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">+{more}</span>
                    )}
                  </div>
                )}

                <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                  Ver ano <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}