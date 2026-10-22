import { Tv, Radio, Swords, Trophy, Clock } from "lucide-react";
import { formatMatchDateTime } from "@/components/home/homeBroadcastDefaults";

export default function BroadcastSquares({
  streams,
  matches,
  selectedMode,
  selectedId,
  onSelectStream,
  onSelectMatch,
}) {
  return (
    <div className="flex flex-col justify-between gap-5 rounded-3xl border border-border bg-card/70 p-5 backdrop-blur-md lg:col-span-4">
      {/* Category 1: STREAMS */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-[#ff66aa]" />
            <h3 className="font-heading text-xs font-extrabold uppercase tracking-wider text-foreground">
              Streams
            </h3>
          </div>
          <span className="text-[11px] text-muted-foreground">Canais ao vivo</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {streams.map((st) => {
            const active = selectedMode === "stream" && selectedId === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStream(st)}
                className={`group relative flex aspect-square flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? "border-primary bg-primary/15 shadow-sm ring-2 ring-primary/50"
                    : "border-border bg-background/70 hover:border-primary/40 hover:bg-secondary/60"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground group-hover:text-foreground"
                    }`}
                  >
                    <Tv className="h-4 w-4" />
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {st.badge}
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#ff66aa]" />
                    <span className="font-heading text-sm font-extrabold tracking-tight">
                      {st.label}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                    {st.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-border/60" />

      {/* Category 2: MATCHES */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Swords className="h-4 w-4 text-primary" />
            <h3 className="font-heading text-xs font-extrabold uppercase tracking-wider text-foreground">
              Matches
            </h3>
          </div>
          <span className="text-[11px] text-muted-foreground">Datas & info</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {matches.map((m) => {
            const active = selectedMode === "match" && selectedId === m.id;
            const dt = formatMatchDateTime(m.scheduled_date);
            const isQual = m.match_type === "qualifiers";
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMatch(m)}
                className={`group relative flex aspect-square flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? "border-primary bg-primary/15 shadow-sm ring-2 ring-primary/50"
                    : "border-border bg-background/70 hover:border-primary/40 hover:bg-secondary/60"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground group-hover:text-foreground"
                    }`}
                  >
                    {isQual ? <Trophy className="h-4 w-4" /> : <Swords className="h-4 w-4" />}
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                      isQual ? "bg-primary/20 text-primary" : "bg-accent/20 text-accent"
                    }`}
                  >
                    {isQual ? "QUALIFIERS" : "SCRIM"}
                  </span>
                </div>

                <div>
                  <div className="font-heading text-sm font-extrabold tracking-tight">
                    {m.label}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {m.subtitle}
                  </p>
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-secondary/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                    <Clock className="h-2.5 w-2.5 text-primary" />
                    {dt ? `${dt.dateShort} ${dt.timeBr}` : m.date_label || "Ver data"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}