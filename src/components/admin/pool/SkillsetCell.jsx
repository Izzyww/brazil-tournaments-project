import { useState } from "react";
import { Tag } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { SKILLSET_TAGS } from "@/lib/poolConstants";

// Horizontal skillset picker: Primário and Secundário sit side-by-side, each
// with its own scroll list, so the popover stays short instead of one tall
// stacked column. Info-only; surfaced publicly on the mappool page.
function TagList({ value, onPick }) {
  return (
    <div className="max-h-56 space-y-0.5 overflow-y-auto pr-1">
      <button
        type="button"
        onClick={() => onPick("")}
        className={
          "flex w-full items-center rounded px-2 py-1 text-left text-xs transition-colors " +
          (!value ? "bg-primary text-primary-foreground" : "hover:bg-secondary")
        }
      >
        —
      </button>
      {SKILLSET_TAGS.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onPick(s)}
          className={
            "flex w-full items-center rounded px-2 py-1 text-left text-xs transition-colors " +
            (value === s ? "bg-primary text-primary-foreground" : "hover:bg-secondary")
          }
        >
          {s}
        </button>
      ))}
    </div>
  );
}

export default function SkillsetCell({ map, onUpdate }) {
  const [open, setOpen] = useState(false);
  const primary = map.skillset || "";
  const secondary = map.secondary_skillset || "";
  const label = primary || secondary
    ? `${primary || "—"}${secondary ? " + " + secondary : ""}`
    : "—";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Definir skillsets"
          className="inline-flex h-7 max-w-[150px] items-center gap-1 rounded-md border border-border px-2.5 text-[11px] font-medium hover:bg-secondary"
        >
          <Tag className="h-3 w-3 shrink-0" />
          <span className="truncate">{label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[320px] p-2">
        <div className="flex gap-2">
          <div className="flex-1">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Primário</div>
            <TagList value={primary} onPick={(v) => onUpdate(map.id, { skillset: v })} />
          </div>
          <div className="w-px self-stretch bg-border" />
          <div className="flex-1">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Secundário</div>
            <TagList value={secondary} onPick={(v) => onUpdate(map.id, { secondary_skillset: v })} />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}