import { useState } from "react";
import { Tag } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { SKILLSET_TAGS } from "@/lib/poolConstants";

// Popover menu (styled like the skillset-multipliers editor) for picking a
// map's primary and secondary skillset tags. Info-only; surfaced publicly on
// the mappool page. Kept in English per the team's taxonomy.
function Row({ active, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs transition-colors " +
        (active ? "bg-primary text-primary-foreground" : "hover:bg-secondary")
      }
    >
      <span className="truncate">{label}</span>
    </button>
  );
}

function Section({ title, value, onPick }) {
  return (
    <>
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</div>
      <div className="mb-2 max-h-44 space-y-0.5 overflow-y-auto">
        <Row active={!value} label="—" onClick={() => onPick("")} />
        {SKILLSET_TAGS.map((s) => (
          <Row key={s} active={value === s} label={s} onClick={() => onPick(s)} />
        ))}
      </div>
    </>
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
          className="inline-flex max-w-[150px] items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-secondary"
        >
          <Tag className="h-3 w-3 shrink-0" />
          <span className="truncate">{label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 p-2">
        <Section title="Primário" value={primary} onPick={(v) => onUpdate(map.id, { skillset: v })} />
        <Section title="Secundário" value={secondary} onPick={(v) => onUpdate(map.id, { secondary_skillset: v })} />
      </PopoverContent>
    </Popover>
  );
}