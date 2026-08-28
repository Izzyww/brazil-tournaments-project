import { useState } from "react";
import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import { Trophy, ArrowRight } from "lucide-react";
import { STANDINGS, STANDING_RANK } from "@/lib/owcEditions";

// Two-pane history browser: compact edition rail (left / top on mobile) +
// selected-year preview panel (right / below). Replaces the endless timeline
// so every edition is reachable without scrolling through them all.
export default function HistoryExplorer({ editions, playersByEdition, standings, initialId }) {
  const map = standings || STANDINGS;
  const [selectedId, setSelectedId] = useState(initialId || editions[0]?.id);

  if (!editions || editions.length === 0) {
    return <p className="text-muted-foreground">Carregando linha do tempo…</p>;
  }

  const selected = editions.find((e) => e.id === selectedId) || editions[0];
  const roster = playersByEdition[selected.id] || [];
  const standing = map[selected.id];
  const rank = STANDING_RANK[selected.id];
  const totalRanked = Object.keys(STANDING_RANK).length;

  const RailButton = ({ ed }) => {
    const s = map[ed.id];
    const active = ed.id === selected.id;
    return (
      <button
        onClick={() => setSelectedId(ed.id)}
        className={
          "group flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors " +
          (active ? "border-primary bg-primary/10" : "border-border bg-card/40 hover:bg-card/80")
        }
      >
        <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary">
          {ed.banner ? (
            <Image src={ed.banner} alt="" fittingType="fill" className="h-full w-full object-cover opacity-70" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/20 to-transparent" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-heading text-xl font-extrabold leading-none tracking-tight">{ed.label}</div>
          {s && (
            <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Trophy className={"h-3 w-3 " + (active ? "text-primary" : "")} />
              <span className={active ? "text-primary" : ""}>{s.standing}</span>
            </div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      {/* Rail */}
      <div className="lg:sticky lg:top-24 lg:max-h-[72vh] lg:overflow-y-auto lg:pr-1">
        {/* mobile: horizontal scroller */}
        <div className="flex gap-2 overflow-x-auto pb-2 lg:hidden">
          {editions.map((ed) => (
            <button
              key={ed.id}
              onClick={() => setSelectedId(ed.id)}
              className={
                "shrink-0 rounded-lg border px-3 py-2 text-left " +
                (ed.id === selected.id ? "border-primary bg-primary/10" : "border-border bg-card/50")
              }
            >
              <div className="font-heading text-lg font-extrabold leading-none">{ed.label}</div>
              <div className="mt-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                {map[ed.id]?.standing || "—"}
              </div>
            </button>
          ))}
        </div>
        {/* desktop: vertical list */}
        <div className="hidden space-y-1.5 lg:block">
          {editions.map((ed) => (
            <RailButton key={ed.id} ed={ed} />
          ))}
        </div>
      </div>

      {/* Panel */}
      <div className="min-w-0">
        <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card/60 backdrop-blur-md">
          <div className="relative h-44 shrink-0 sm:h-56">
            {selected.banner ? (
              <Image src={selected.banner} alt="" fittingType="fill" className="h-full w-full object-cover opacity-60" />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-primary/20 via-accent/10 to-transparent" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5">
              <div className="font-heading text-5xl font-extrabold leading-none tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] sm:text-6xl">
                {selected.label}
              </div>
              {standing && (
                <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium backdrop-blur">
                  <Trophy className="h-3.5 w-3.5 text-primary" />
                  <span className="text-muted-foreground">{standing.stage}</span>
                  <span className="font-heading font-bold text-primary">· {standing.standing}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-5 p-5">
            {standing && (
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-border bg-secondary/40 px-3 py-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Resultado</div>
                  <div className="mt-0.5 font-heading text-sm font-bold text-primary">{standing.standing}</div>
                </div>
                <div className="rounded-xl border border-border bg-secondary/40 px-3 py-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Fase</div>
                  <div className="mt-0.5 truncate text-sm font-semibold">{standing.stage}</div>
                </div>
                <div className="rounded-xl border border-border bg-secondary/40 px-3 py-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Elenco</div>
                  <div className="mt-0.5 font-heading text-sm font-bold">{roster.length}</div>
                </div>
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Elenco</div>
              {roster.length > 0 ? (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                  {roster.map((p) => (
                    <a
                      key={p.id || p.username}
                      href={`https://osu.ppy.sh/users/${encodeURIComponent(p.username)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-2.5 rounded-xl border border-border bg-secondary/40 px-2.5 py-2 transition-colors hover:border-primary/50 hover:bg-card"
                    >
                      {p.avatar_url ? (
                        <Image src={p.avatar_url} alt={p.username} fittingType="fill" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted font-heading text-sm font-bold text-muted-foreground">
                          {p.username ? p.username.charAt(0).toUpperCase() : "?"}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold leading-tight">{p.username}</span>
                        {p.reserve && (
                          <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Reserva</span>
                        )}
                      </span>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">Sem elenco cadastrado.</p>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              {rank ? (
                <div className="text-xs text-muted-foreground">
                  Posição histórica <span className="font-heading font-bold text-primary">#{rank}</span> de {totalRanked}
                </div>
              ) : (
                <span />
              )}
              <Link
                to={`/history/${selected.id}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium transition-colors hover:border-primary/50 hover:text-primary"
              >
                Ver ano <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}