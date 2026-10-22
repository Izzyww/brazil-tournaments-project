import { Link } from "react-router-dom";
import {
  Tv,
  CalendarDays,
  Clock,
  Trophy,
  ExternalLink,
  Radio,
  Users,
  ChevronRight,
  Crown,
  MapPin,
} from "lucide-react";
import { Image } from "@/components/ui/image";
import { formatMatchDateTime } from "@/components/home/homeBroadcastDefaults";

export default function BroadcastStage({
  selectedMode,
  activeStream,
  activeMatch,
  streams,
  matches,
  teamB,
  teamC,
  upcomingLobbies,
  onSelectStream,
  onSelectMatch,
}) {
  const parentHost =
    typeof window !== "undefined" && window.location?.hostname
      ? window.location.hostname
      : "localhost";

  const activeMatchTime = activeMatch ? formatMatchDateTime(activeMatch.scheduled_date) : null;

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card/80 backdrop-blur-md lg:col-span-8">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/40 px-5 py-3.5">
        {selectedMode === "stream" ? (
          <>
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff66aa] opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ff66aa]" />
              </span>
              <span className="font-heading text-xs font-extrabold uppercase tracking-wider">
                Stream · {activeStream.label}
              </span>
              <span className="rounded bg-primary/15 px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
                {activeStream.badge}
              </span>
            </div>
            {activeStream.channel && (
              <a
                href={`https://twitch.tv/${activeStream.channel}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-opacity hover:opacity-80"
              >
                twitch.tv/{activeStream.channel}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2.5">
              <CalendarDays className="h-4 w-4 text-primary" />
              <span className="font-heading text-xs font-extrabold uppercase tracking-wider">
                Ficha da Partida · {activeMatch.label}
              </span>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  activeMatch.match_type === "qualifiers"
                    ? "bg-primary/20 text-primary"
                    : "bg-accent/20 text-accent"
                }`}
              >
                {activeMatch.match_type === "qualifiers" ? "QUALIFIERS" : "SCRIM"}
              </span>
            </div>
            <Link
              to="/schedule"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-opacity hover:opacity-80"
            >
              Ver lobbies agendados
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </>
        )}
      </div>

      {/* Stage Body: Live Twitch Stream OR Match Date & Information */}
      {selectedMode === "stream" ? (
        activeStream.channel ? (
          <div className="relative aspect-video w-full bg-black">
            <iframe
              key={activeStream.channel}
              src={`https://player.twitch.tv/?channel=${encodeURIComponent(
                activeStream.channel
              )}&parent=${encodeURIComponent(parentHost)}&muted=true`}
              title={`Stream ${activeStream.label}`}
              className="h-full w-full border-0"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="flex aspect-video w-full flex-col items-center justify-center bg-gradient-to-br from-background via-card to-secondary/50 p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
              <Tv className="h-8 w-8" />
            </div>
            <span className="mt-4 rounded-full bg-accent/15 px-3 py-1 font-mono text-xs font-bold uppercase text-accent">
              Canal de Scrims · Bootcamp B & C
            </span>
            <h3 className="mt-3 font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              Transmissão de Scrims (Time B vs Time C)
            </h3>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              {activeStream.description} Assim que o canal de transmissão das scrims estiver ativo,
              a live aparecerá diretamente neste painel.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {matches[0] && (
                <button
                  type="button"
                  onClick={() => onSelectMatch(matches[0])}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <CalendarDays className="h-4 w-4" />
                  Ver datas e informações das partidas
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectStream(streams[0])}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-xs font-semibold text-foreground hover:bg-secondary"
              >
                <Radio className="h-4 w-4 text-[#ff66aa]" />
                Assistir osulive
              </button>
            </div>
          </div>
        )
      ) : (
        /* Match Details View (No Twitch embed — shows date, format, lobbies, and team info) */
        <div className="flex min-h-[26rem] flex-1 flex-col justify-between bg-gradient-to-br from-card via-background/90 to-secondary/40 p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <Trophy className="h-3.5 w-3.5" />
                {activeMatch.stage || "Bootcamp OWC Brasil"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 py-1 font-mono text-xs font-semibold text-muted-foreground">
                {activeMatch.format || "Formato OWC"}
              </span>
            </div>

            <h3 className="mt-4 font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              {activeMatch.title}
            </h3>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {activeMatch.description}
            </p>

            {/* Date, Time & Match Metadata Cards */}
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <CalendarDays className="h-4 w-4" />
                  Data da Partida
                </div>
                <div className="mt-2 font-heading text-base font-extrabold tracking-tight sm:text-lg">
                  {activeMatchTime
                    ? `${activeMatchTime.wd}, ${activeMatchTime.dateBr}`
                    : activeMatch.date_label || "Neste fim de semana"}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  Calendário do Bootcamp OWC
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card/80 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
                  <Clock className="h-4 w-4" />
                  Horário (BRT)
                </div>
                <div className="mt-2 font-mono text-base font-extrabold tracking-tight sm:text-lg">
                  {activeMatchTime
                    ? `${activeMatchTime.timeBr} UTC-3`
                    : activeMatch.time_label || "Consulte os lobbies"}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  Horário oficial de Brasília
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card/80 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Users className="h-4 w-4 text-[#ff66aa]" />
                  Participantes
                </div>
                <div className="mt-2 font-heading text-base font-extrabold tracking-tight">
                  {activeMatch.teams_label || "Time B & Time C"}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {activeMatch.referee ? `Org: ${activeMatch.referee}` : "Bootcamp Brasil"}
                </div>
              </div>
            </div>

            {/* If Qualifiers is selected and there are lobbies, show a compact lobby schedule strip */}
            {activeMatch.match_type === "qualifiers" && upcomingLobbies.length > 0 && (
              <div className="mt-5 rounded-2xl border border-border bg-background/60 p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-heading font-bold uppercase tracking-wider text-muted-foreground">
                    Lobbies de Qualifiers Recentes / Agendados
                  </span>
                  <Link to="/schedule" className="font-semibold text-primary hover:underline">
                    Ver todos ({upcomingLobbies.length})
                  </Link>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {upcomingLobbies.slice(0, 3).map((l) => {
                    const ldt = formatMatchDateTime(l.scheduled_date);
                    return (
                      <Link
                        key={l.id}
                        to={l.schedule_id ? `/schedule/${l.schedule_id}` : "/schedule"}
                        className="flex items-center justify-between rounded-xl border border-border/80 bg-card/80 px-3 py-2 text-xs transition-colors hover:border-primary/40"
                      >
                        <span className="font-mono font-bold text-primary">Lobby {l.lobby_id}</span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {ldt ? `${ldt.dateShort} · ${ldt.timeBr}` : "—"}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Team B & Team C Roster Preview */}
            {(teamB.length > 0 || teamC.length > 0) && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-chart-2/30 bg-chart-2/5 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-heading text-xs font-extrabold uppercase tracking-wider text-chart-2">
                      Time B
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {teamB.length} jogadores
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {teamB.map((p) => (
                      <span
                        key={p.osu_user_id || p.username}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-card/90 px-2 py-1 text-xs font-semibold"
                      >
                        {p.avatar_url && (
                          <Image
                            src={p.avatar_url}
                            alt={p.username}
                            className="h-4 w-4 rounded-full"
                            fittingType="fill"
                          />
                        )}
                        {p.username}
                        {p.captain && <Crown className="h-3 w-3 fill-current text-primary" />}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-chart-4/30 bg-chart-4/5 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-heading text-xs font-extrabold uppercase tracking-wider text-chart-4">
                      Time C
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {teamC.length} jogadores
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {teamC.map((p) => (
                      <span
                        key={p.osu_user_id || p.username}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-card/90 px-2 py-1 text-xs font-semibold"
                      >
                        {p.avatar_url && (
                          <Image
                            src={p.avatar_url}
                            alt={p.username}
                            className="h-4 w-4 rounded-full"
                            fittingType="fill"
                          />
                        )}
                        {p.username}
                        {p.captain && <Crown className="h-3 w-3 fill-current text-primary" />}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer bar inside Match Info stage */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              <span>
                Para assistir à transmissão ao vivo, selecione um canal em{" "}
                <strong className="text-foreground">Streams</strong> ao lado.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/mappool"
                className="rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-secondary"
              >
                Ver Mappools
              </Link>
              <Link
                to="/schedule"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Abrir Lobbies & Horários
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}