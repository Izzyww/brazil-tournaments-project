import { Lock, Check } from "lucide-react";

export default function DanCard({ dan, active, unlocked, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={!unlocked}
      className={[
        "relative flex flex-col items-start gap-1.5 rounded-xl border-2 p-4 text-left transition-all duration-150",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-[1.03]"
          : unlocked
          ? "border-border bg-card hover:border-primary/40 hover:bg-secondary hover:shadow-sm"
          : "border-border bg-card/30 opacity-50 cursor-not-allowed",
      ].join(" ")}
    >
      {/* top row: number + icon */}
      <div className="flex w-full items-center justify-between">
        <span
          className={[
            "font-heading text-3xl font-extrabold leading-none tracking-tight",
            active ? "text-primary-foreground" : "text-foreground",
          ].join(" ")}
        >
          #{dan.number}
        </span>
        <span
          className={[
            "flex h-6 w-6 items-center justify-center rounded-full",
            active
              ? "bg-primary-foreground/20"
              : unlocked
              ? "bg-accent/10"
              : "bg-muted",
          ].join(" ")}
        >
          {!unlocked ? (
            <Lock className="h-3.5 w-3.5 text-muted-foreground" />
          ) : active ? (
            <Check className="h-3.5 w-3.5 text-primary-foreground" />
          ) : (
            <Check className="h-3.5 w-3.5 text-accent" />
          )}
        </span>
      </div>

      {/* name */}
      <span
        className={[
          "text-xs font-semibold",
          active ? "text-primary-foreground/90" : "text-foreground/80",
        ].join(" ")}
      >
        {dan.name || `Dan #${dan.number}`}
      </span>

      {/* rank cutoff */}
      <span
        className={[
          "text-[10px]",
          active ? "text-primary-foreground/60" : "text-muted-foreground",
        ].join(" ")}
      >
        Rank ≤ {(dan.rank_cutoff ?? 0).toLocaleString("en-US")}
      </span>

      {/* active accent bar */}
      {active && (
        <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-primary-foreground/40" />
      )}
    </button>
  );
}