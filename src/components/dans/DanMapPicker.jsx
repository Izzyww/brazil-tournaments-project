import { Image } from "@/components/ui/image";
import { MOD_TONES } from "@/lib/modColors";

// Grid picker for the per-map leaderboard: up to 9 chips per row (the page
// limit) — no horizontal scrolling. Plain image thumbnails: clicking a chip
// only selects the map, never plays audio.
export default function DanMapPicker({ maps, counts, selectedId, onSelect }) {
  return (
    <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
      {maps.map((m) => {
        const on = String(m.id) === String(selectedId);
        const tone = MOD_TONES[m.mod] || MOD_TONES.NM;
        const n = counts.get(String(m.id)) || 0;
        const cover = m.cover?.card || m.cover?.list || m.cover?.cover;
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
              "relative aspect-[4/3] cursor-pointer overflow-hidden rounded-lg border bg-card transition-colors " +
              (on
                ? "border-primary ring-2 ring-primary/40"
                : "border-border hover:border-muted-foreground/40")
            }
          >
            {cover && <Image src={cover} alt="" className="h-full w-full object-cover" fittingType="fill" />}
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