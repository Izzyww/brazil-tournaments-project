import { useState } from "react";
import { MAP_CATEGORIES_2025, playerByName, profileUrl, formatScore } from "@/lib/tryouts2025";
import { ChevronDown } from "lucide-react";

function MapCard({ map }) {
  return (
    <div className="rounded-xl border border-border bg-card/60 p-3 backdrop-blur">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{map.key}</span>
        <span className="rounded-full border border-border bg-secondary px-2 py-0.5 font-mono text-[10px] font-bold text-muted-foreground">
          {map.mult}
        </span>
      </div>
      <div className="mt-1 line-clamp-2 text-sm font-medium leading-tight" title={map.name}>{map.name}</div>
      <div className="mt-2 space-y-1 border-t border-border pt-2">
        {map.top.map((entry, i) => {
          const score = entry[1];
          return (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className="font-mono text-xs font-bold text-muted-foreground">#{i + 1}</span>
              <span className="flex-1 truncate">
                {(() => {
                  const p = playerByName(entry[0]);
                  const url = p ? profileUrl(p.osu_id) : null;
                  return url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium hover:text-primary">{entry[0]}</a>
                  ) : (
                    <span className="font-medium">{entry[0]}</span>
                  );
                })()}
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums">{formatScore(score)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MapBreakdown() {
  const [open, setOpen] = useState(MAP_CATEGORIES_2025[0].cat);
  return (
    <div className="space-y-3">
      {MAP_CATEGORIES_2025.map((cat) => {
        const isOpen = open === cat.cat;
        return (
          <div key={cat.cat} className="overflow-hidden rounded-2xl border border-border bg-card/40 backdrop-blur">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : cat.cat)}
              className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-secondary/50"
            >
              <span className="font-heading text-lg font-extrabold">{cat.label}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {cat.maps.length} mapas
                <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </span>
            </button>
            {isOpen && (
              <div className="grid grid-cols-1 gap-3 border-t border-border p-4 sm:grid-cols-2 lg:grid-cols-3">
                {cat.maps.map((m) => (
                  <MapCard key={m.key} map={m} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}