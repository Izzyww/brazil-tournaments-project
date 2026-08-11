import { Users } from "lucide-react";

const RING_BG =
  "repeating-radial-gradient(circle at 50% 50%, hsl(var(--primary) / 0.45) 0px, hsl(var(--primary) / 0.45) 6px, transparent 6px, transparent 20px)";

export default function RosterChevron({ year, side, count, onOpen }) {
  const clipPath =
    side === "left"
      ? "polygon(0 0, calc(100% - 46px) 0, 100% 50%, calc(100% - 46px) 100%, 0 100%)"
      : "polygon(46px 0, 100% 0, 100% 100%, 46px 100%, 0 50%)";

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative block h-28 w-full overflow-hidden bg-card transition-transform duration-300 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={{ clipPath }}
    >
      {/* blurred banner backdrop */}
      <div
        className="absolute inset-0 opacity-25 blur-md transition-opacity duration-300 group-hover:opacity-40"
        style={{ background: RING_BG }}
      />
      <div className="absolute inset-0 bg-gradient-to-tr from-background/70 via-background/20 to-transparent" />

      {/* year label */}
      <div
        className={`relative z-10 flex h-full items-center gap-4 px-8 ${
          side === "left" ? "justify-start pl-10" : "justify-end pr-10"
        }`}
      >
        <div className={side === "left" ? "text-left" : "text-right"}>
          <div className="font-heading text-5xl font-extrabold leading-none tracking-tight sm:text-6xl">
            {year}
          </div>
          <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Users className="h-3.5 w-3.5" /> {count} {count === 1 ? "jogador" : "jogadores"}
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-border" style={{ clipPath }} />
    </button>
  );
}