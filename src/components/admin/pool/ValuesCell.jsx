import { useEffect, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { DEFAULT_SKILLSETS } from "@/lib/poolDefaults";

// Todos os skillsets padrão sempre aparecem aqui, mesmo que o pool só use
// alguns deles no assembly — os do Config vêm primeiro, na ordem definida lá.
function allSkillsets(config) {
  const out = [];
  const seen = new Set();
  for (const s of [...(config?.skillsets || []), ...DEFAULT_SKILLSETS]) {
    const id = String(s.id || "").toUpperCase();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({ id: s.id, name: s.name || s.id });
  }
  return out;
}

// A per-skillset weight editor for one map. Opens a portaled popover (not
// clipped by the table's overflow) with a numeric input per config skillset.
// The saved `weights` object ({ SKILLSET: multiplier }) feeds the ranking math.
export default function ValuesCell({ map, config, onSave }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({});

  useEffect(() => {
    if (open) setDraft(map.weights || {});
  }, [open, map.weights]);

  const set = (id, v) =>
    setDraft((d) => ({ ...d, [id]: v === "" ? "" : Math.max(0, Number(v)) }));

  const activeCount = Object.values(map.weights || {}).filter((w) => Number(w) > 0).length;
  const chips = Object.entries(map.weights || {})
    .filter(([, w]) => Number(w) > 0)
    .slice(0, 3)
    .map(([k, w]) => `${k} ${w}×`);

  const save = () => {
    const cleaned = {};
    for (const [k, v] of Object.entries(draft)) if (Number(v) > 0) cleaned[k] = Number(v);
    onSave(cleaned);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Definir valores por skillset"
          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-secondary"
        >
          <SlidersHorizontal className="h-3 w-3" />
          {activeCount > 0 ? <span className="font-semibold text-primary">{activeCount}×</span> : <span className="text-muted-foreground">—</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Skillset values (pesos p/ o cálculo)
        </div>
        {chips.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1">
            {Object.entries(map.weights || {}).filter(([, w]) => Number(w) > 0).map(([k, w]) => (
              <span key={k} className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">{k} {w}×</span>
            ))}
          </div>
        )}
        <div className="max-h-60 space-y-1.5 overflow-y-auto">
          {allSkillsets(config).map((s) => (
            <div key={s.id} className="flex items-center gap-2">
              <span className="w-28 truncate text-xs" title={s.name}>{s.name}</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={draft[s.id] ?? ""}
                onChange={(e) => set(s.id, e.target.value)}
                placeholder="0"
                className="w-20 rounded border border-input bg-background px-2 py-1 text-xs tabular-nums"
              />
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-end gap-1.5">
          <button onClick={() => setOpen(false)} className="rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-secondary">Cancelar</button>
          <button onClick={save} className="rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">Salvar</button>
        </div>
      </PopoverContent>
    </Popover>
  );
}