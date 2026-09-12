import { useState } from "react";
import { Search, Tag } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { SKILLSET_TAGS } from "@/lib/poolConstants";

// Horizontal skillset picker: Primário and Secundário sit side-by-side, each
// with its own scroll list, so the popover stays short instead of one tall
// stacked column. Info-only; surfaced publicly on the mappool page.
function TagList({ value, onPick, query }) {
  // Subsequence match: "flo" hits "Flow", "Flow Alt", "Light Flow"... and
  // "fat" also hits "Flow Alt" (letters in order, gaps allowed).
  const matches = SKILLSET_TAGS.filter((s) => {
    const hay = s.toLowerCase();
    let i = 0;
    for (const ch of query.toLowerCase().replace(/\s+/g, "")) {
      i = hay.indexOf(ch, i) + 1;
      if (i === 0) return false;
    }
    return true;
  });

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
      {matches.length === 0 && (
        <div className="px-2 py-1 text-[11px] text-muted-foreground">Nenhum skillset</div>
      )}
      {matches.map((s) => (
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
  const [query, setQuery] = useState("");
  const primary = map.skillset || "";
  const secondary = map.secondary_skillset || "";
  const label = primary || secondary
    ? `${primary || "—"}${secondary ? " + " + secondary : ""}`
    : "—";

  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQuery(""); }}>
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
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar skillset…"
            className="h-7 w-full rounded-md border border-border bg-background pl-7 pr-2 text-xs outline-none focus:border-primary"
          />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Primário</div>
            <TagList value={primary} query={query} onPick={(v) => onUpdate(map.id, { skillset: v })} />
          </div>
          <div className="w-px self-stretch bg-border" />
          <div className="flex-1">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Secundário</div>
            <TagList value={secondary} query={query} onPick={(v) => onUpdate(map.id, { secondary_skillset: v })} />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}