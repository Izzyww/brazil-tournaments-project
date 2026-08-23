import { useEffect, useState } from "react";
import { Target } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";

const TYPES = [
  { id: "none", label: "Nenhum" },
  { id: "fc", label: "Full Combo" },
  { id: "min_score", label: "Score mínimo" },
  { id: "min_score_acc", label: "Score + Acc mínimos" },
];

const short = (eff) => {
  const t = eff.requirement_type || "none";
  if (t === "none") return null;
  if (t === "fc") return "FC";
  if (t === "min_score") return `${(eff.min_score ?? 0).toLocaleString("pt-BR")}`;
  return `${(eff.min_score ?? 0).toLocaleString("pt-BR")} · ${(eff.min_acc ?? 0)}%`;
};

// Per-map Dan completion gate editor. Only rendered for dan-mode pools.
export default function RequirementCell({ map, globalReq, onSave }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({});

  const ownType = map.requirement_type || "none";
  const g = globalReq && globalReq.requirement_type && globalReq.requirement_type !== "none" ? globalReq : null;
  const usingGlobal = ownType === "none" && !!g;
  const eff = usingGlobal
    ? { requirement_type: g.requirement_type, min_score: g.min_score, min_acc: g.min_acc }
    : { requirement_type: ownType, min_score: map.min_score, min_acc: map.min_acc };

  useEffect(() => {
    if (!open) return;
    const t = map.requirement_type || "none";
    const gg = globalReq && globalReq.requirement_type && globalReq.requirement_type !== "none" ? globalReq : null;
    const e = t === "none" && gg ? gg : { requirement_type: t, min_score: map.min_score, min_acc: map.min_acc };
    setDraft({
      requirement_type: e.requirement_type || "none",
      min_score: e.min_score ?? "",
      min_acc: e.min_acc ?? "",
    });
  }, [open, map, globalReq]);

  const setType = (v) => setDraft((d) => ({ ...d, requirement_type: v }));
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  const save = () => {
    const out = { requirement_type: draft.requirement_type };
    if (draft.requirement_type === "min_score" || draft.requirement_type === "min_score_acc") {
      out.min_score = Number(draft.min_score) || 0;
    }
    if (draft.requirement_type === "min_score_acc") {
      out.min_acc = Number(draft.min_acc) || 0;
    }
    onSave(out);
    setOpen(false);
  };

  const label = short(eff);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Definir requisito de conclusão"
          className={
            "inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[10px] font-medium hover:bg-secondary " +
            (label ? "text-primary" : "text-muted-foreground")
          }
        >
          <Target className="h-3 w-3" />
          {label || "—"}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Requisito de conclusão
        </div>
        {usingGlobal && (
          <div className="mb-2 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-medium text-primary">
            Usando o requisito global do pool. Salvar cria uma sobrescrita individual.
          </div>
        )}
        <div className="space-y-2">
          <select
            value={draft.requirement_type || "none"}
            onChange={(e) => setType(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs"
          >
            {TYPES.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
          {(draft.requirement_type === "min_score" || draft.requirement_type === "min_score_acc") && (
            <div>
              <label className="text-[10px] text-muted-foreground">Score mínimo</label>
              <input
                type="number"
                min="0"
                step="10000"
                value={draft.min_score ?? ""}
                onChange={(e) => set("min_score", e.target.value)}
                placeholder="ex. 500000"
                className="mt-0.5 w-full rounded border border-input bg-background px-2 py-1 text-xs tabular-nums"
              />
            </div>
          )}
          {draft.requirement_type === "min_score_acc" && (
            <div>
              <label className="text-[10px] text-muted-foreground">Acc mínima (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={draft.min_acc ?? ""}
                onChange={(e) => set("min_acc", e.target.value)}
                placeholder="ex. 98.5"
                className="mt-0.5 w-full rounded border border-input bg-background px-2 py-1 text-xs tabular-nums"
              />
            </div>
          )}
        </div>
        <div className="mt-3 flex justify-end gap-1.5">
          <button onClick={() => setOpen(false)} className="rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-secondary">Cancelar</button>
          <button onClick={save} className="rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">Salvar</button>
        </div>
      </PopoverContent>
    </Popover>
  );
}