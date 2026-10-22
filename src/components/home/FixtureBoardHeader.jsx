import { Link } from "react-router-dom";
import { Sparkles, Swords, ChevronRight, CalendarDays } from "lucide-react";
import { formatMatchDateTime } from "@/components/home/homeBroadcastDefaults";

export default function FixtureBoardHeader({
  matches,
  upcomingLobbies,
  selectedMode,
  selectedId,
  onSelectMatch,
}) {
  const featured = matches[0];

  return (
    <div className="mb-6 grid gap-5 lg:grid-cols-12 lg:items-stretch">
      {/* Left: Title & Featured Bootcamp Card */}
      <div className="flex flex-col justify-between rounded-3xl border border-border bg-card/70 p-6 backdrop-blur-md sm:p-8 lg:col-span-7">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            osu! World Cup 2026 · Bootcamp & Agenda
          </div>
          <h1 className="mt-4 font-heading text-3xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl">
            <span style={{ color: "#ff66aa" }}>osu!</span> world cup 2026
            <br />
            <span className="text-primary">Brazil</span> SCHEDULE
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Acompanhe as transmissões ao vivo da OWC e o nosso bootcamp com o{" "}
            <strong className="text-foreground">Time B</strong> e{" "}
            <strong className="text-foreground">Time C</strong> jogando Qualifiers individuais e
            scrims.
          </p>
        </div>

        {featured && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-secondary/50 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Swords className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
                    Destaque da Semana
                  </span>
                  <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary">
                    BOOTCAMP B & C
                  </span>
                </div>
                <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight sm:text-lg">
                  {featured.title}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectMatch(featured)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Ver detalhes
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <Link
                to="/schedule"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card/80 px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-secondary"
              >
                Lobbies
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Right: Date-Grouped Upcoming Schedule Board */}
      <div className="flex flex-col justify-between rounded-3xl border border-border bg-card/70 p-6 backdrop-blur-md sm:p-7 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              <h2 className="font-heading text-sm font-extrabold uppercase tracking-wider">
                Cronograma de Partidas
              </h2>
            </div>
            <Link
              to="/schedule"
              className="text-xs font-semibold text-primary transition-opacity hover:opacity-80"
            >
              Agenda completa →
            </Link>
          </div>

          <div className="mt-4 space-y-2.5">
            {matches.map((m) => {
              const dt = formatMatchDateTime(m.scheduled_date);
              const isSelected = selectedMode === "match" && selectedId === m.id;
              const isQual = m.match_type === "qualifiers";
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMatch(m)}
                  className={`group flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                    isSelected
                      ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                      : "border-border bg-background/60 hover:border-primary/40 hover:bg-secondary/50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          isQual ? "bg-primary/20 text-primary" : "bg-accent/20 text-accent"
                        }`}
                      >
                        {isQual ? "Qualifiers" : "Scrim"}
                      </span>
                      <span className="truncate text-xs font-medium text-muted-foreground">
                        {m.stage || m.subtitle}
                      </span>
                    </div>
                    <div className="mt-1 truncate font-heading text-sm font-bold tracking-tight text-foreground">
                      {m.title || m.label}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-xs font-bold text-primary">
                      {dt ? `${dt.wd.slice(0, 3)}, ${dt.dateShort}` : m.date_label || "Fim de semana"}
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground">
                      {dt ? `${dt.timeBr} BRT` : m.time_label || "Horário a definir"}
                    </div>
                  </div>
                </button>
              );
            })}

            {upcomingLobbies.slice(0, 2).map((l) => {
              const dt = formatMatchDateTime(l.scheduled_date);
              return (
                <Link
                  key={l.id}
                  to={l.schedule_id ? `/schedule/${l.schedule_id}` : "/schedule"}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/40 px-3.5 py-2.5 text-xs transition-colors hover:border-primary/40 hover:bg-secondary/40"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="rounded bg-secondary px-2 py-0.5 font-mono text-[11px] font-bold text-foreground">
                      Lobby {l.lobby_id}
                    </span>
                    <span className="truncate text-muted-foreground">
                      Pool {l.both_pools ? "1 & 2" : l.pool_number}
                      {l.referee ? ` · Juiz: ${l.referee}` : ""}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {dt ? `${dt.dateShort} · ${dt.timeBr}` : "—"}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
          <span>Clique em uma partida para abrir a ficha completa abaixo</span>
          <span className="font-mono text-foreground/80">UTC-3 (Brasília)</span>
        </div>
      </div>
    </div>
  );
}