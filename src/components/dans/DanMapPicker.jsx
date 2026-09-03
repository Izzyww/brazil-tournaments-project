import PlayableBanner from "@/components/pool/PlayableBanner";
import { MOD_TONES } from "@/lib/modColors";

// Compact horizontal picker for the per-map leaderboard: one thumbnail chip
// per map (banner + slot + mod + submission count). Clicking a chip selects
// the map; clicking the banner itself plays the audio preview (it stops
// propagation), so preview and selection never conflict.
export default function DanMapPicker({ maps, counts, selectedId, onSelect }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {maps.map((m) => {
        const on = String(m.id) === String(selectedId);
        const tone = MOD_TONES[m.mod] || MOD_TONES.NM;
        const n = counts.get(String(m.id)) || 0;
        return (
          <div
            key={m.id}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(m.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") onSelect(m.id);
            }}
            title={[m.artist, m.title].filter(Boolean).join(" - ")}
            className={
              "relative w-24 shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-card transition-colors " +
              (on
                ? "border-primary ring-2 ring-primary/40"
                : "border-border hover:border-muted-foreground/40")
            }
          >
            <PlayableBanner map={m} className="h-12 w-full rounded-none border-0" />
            <span className="absolute left-1 top-1 rounded bg-black/60 px-1 font-mono text-[9px] font-bold text-white backdrop-blur-sm">
              {m.slot}
            </span>
            <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 font-mono text-[9px] font-bold text-white backdrop-blur-sm">
              {m.mod || "NM"}
            </span>
            <span className="absolute right-1 top-1 rounded bg-black/60 px-1 font-mono text-[9px] text-white backdrop-blur-sm">
              {n}
            </span>
            {on && <span className={"absolute inset-x-0 bottom-0 h-0.5 " + (tone || "")} />}
          </div>
        );
      })}
    </div>
  );
}