import { Lock, Check } from "lucide-react";

// A single dan tier card in the selector grid. `unlocked` reflects whether the
// viewer's global rank meets the dan's rank_cutoff.
export default function DanCard({ dan, active, unlocked, onSelect }) {
  const tone = active
    ? "border-primary bg-primary text-primary-foreground"
    : unlocked
    ? "border-border bg-card hover:bg-secondary"
    : "border-border bg-card/40 opacity-60";

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={!unlocked}
      className={
        "relative flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors " + tone
      }
    >
      <div className="flex w-full items-center justify-between">
        <span className="font-heading text-2xl font-extrabold leading-none">#{dan.number}</span>
        {!unlocked ? (
          <Lock className="h-4 w-4 text-muted-foreground" />
        ) : active ? (
          <Check className="h-4 w-4" />
        ) : null}
      </div>
      <span className={"text-xs font-medium " + (active ? "text-primary-foreground/80" : "text-muted-foreground")}>
        {dan.name || `Dan #${dan.number}`}
      </span>
      <span className={"text-[10px] " + (active ? "text-primary-foreground/70" : "text-muted-foreground/70")}>
        Rank ≤ {(dan.rank_cutoff ?? 0).toLocaleString("en-US")}
      </span>
    </button>
  );
}