import { Lock, Check } from "lucide-react";

// Compact Dan selector. On small screens it's a horizontal strip; on md+ it's
// a sticky vertical rail that stays visible while the workspace scrolls — so
// switching Dans never requires scrolling back up past the content.
export default function DanRail({ dans, activeDanId, isUnlocked, onSelect }) {
  return (
    <div className="md:sticky md:top-6 md:flex md:max-h-[calc(100vh-7rem)] md:flex-col">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Níveis</span>
        <span className="text-[11px] text-muted-foreground">{dans.length}</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 md:grid md:grid-cols-1 md:gap-1.5 md:overflow-y-auto md:pb-0">
        {dans.map((d) => {
          const unlocked = isUnlocked(d);
          const active = d.id === activeDanId;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelect(d.id)}
              disabled={!unlocked}
              className={[
                "group flex min-w-[160px] items-center gap-3 rounded-lg border p-3 text-left transition-all md:min-w-0",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : unlocked
                    ? "border-border bg-card hover:border-primary/40 hover:bg-secondary"
                    : "cursor-not-allowed border-border bg-card/30 opacity-50",
              ].join(" ")}
            >
              <span
                className={[
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-md font-heading text-lg font-extrabold",
                  active ? "bg-primary-foreground/15 text-primary-foreground" : "bg-secondary text-foreground",
                ].join(" ")}
              >
                {d.number}
              </span>
              <span className="min-w-0 flex-1">
                <span className={["block truncate text-xs font-semibold", active ? "text-primary-foreground" : "text-foreground"].join(" ")}>
                  {d.name || `Dan #${d.number}`}
                </span>
                <span className={["block truncate text-[10px]", active ? "text-primary-foreground/70" : "text-muted-foreground"].join(" ")}>
                  Rank ≤ {(d.rank_cutoff ?? 0).toLocaleString("en-US")}
                </span>
              </span>
              <span className="shrink-0">
                {!unlocked ? (
                  <Lock className={["h-3.5 w-3.5", active ? "text-primary-foreground/70" : "text-muted-foreground"].join(" ")} />
                ) : (
                  <Check className={["h-3.5 w-3.5", active ? "text-primary-foreground" : "text-accent"].join(" ")} />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}