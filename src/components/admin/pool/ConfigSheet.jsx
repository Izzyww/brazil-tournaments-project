import { useEffect, useState } from "react";
import { Plus, Trash2, Save, Check, Rocket, Loader2, ChevronUp, ChevronDown } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_MODS } from "@/lib/poolDefaults";

const REQ_TYPES = [
  { id: "none", label: "Nenhum" },
  { id: "fc", label: "Full Combo" },
  { id: "min_score", label: "Score mínimo" },
  { id: "min_score_acc", label: "Score + Acc mínimos" },
];

// The Config tab: define the skillsets for this pool, how many slot husks each
// skillset gets in the assembly, which mods are enabled, and staff/playtesters.
// Also holds the pool-level settings: release status, website-tournament flag,
// and pool deletion.
export default function ConfigSheet({ pool, config, onSave, onToggleRelease, onToggleWebsite, onToggleVisible, canRelease, filledSlots, slotCount, onDelete, busy }) {
  const [draft, setDraft] = useState(config);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const updateSkillset = (idx, field, value) => {
    setDraft((d) => {
      const skillsets = d.skillsets.map((s, i) => (i === idx ? { ...s, [field]: value } : s));
      return { ...d, skillsets };
    });
  };

  const setSlotCount = (id, value) => {
    const n = Math.max(0, Math.min(20, Number(value) || 0));
    setDraft((d) => ({ ...d, slot_counts: { ...d.slot_counts, [id]: n } }));
  };

  const addSkillset = () => {
    setDraft((d) => ({
      ...d,
      skillsets: [...d.skillsets, { id: "", name: "", description: "" }],
      slot_counts: { ...d.slot_counts, "": 0 },
    }));
  };

  const removeSkillset = (idx) => {
    setDraft((d) => {
      const removed = d.skillsets[idx];
      const skillsets = d.skillsets.filter((_, i) => i !== idx);
      const slot_counts = { ...d.slot_counts };
      if (removed?.id) delete slot_counts[removed.id];
      return { ...d, skillsets, slot_counts };
    });
  };

  // A ordem dos skillsets aqui define a ordem dos slots no assembly do Master
  // Pool (buildSlots percorre config.skillsets na ordem).
  const moveSkillset = (idx, dir) => {
    setDraft((d) => {
      const to = idx + dir;
      if (to < 0 || to >= d.skillsets.length) return d;
      const skillsets = [...d.skillsets];
      [skillsets[idx], skillsets[to]] = [skillsets[to], skillsets[idx]];
      return { ...d, skillsets };
    });
  };

  const toggleMod = (m) => {
    setDraft((d) => {
      const enabled = d.enabled_mods.includes(m);
      return { ...d, enabled_mods: enabled ? d.enabled_mods.filter((x) => x !== m) : [...d.enabled_mods, m] };
    });
  };

  const setList = (field, text) => {
    setDraft((d) => ({ ...d, [field]: text.split("\n").map((s) => s.trim()).filter(Boolean) }));
  };

  const setGlobalReq = (field, value) =>
    setDraft((d) => {
      const cur = d.global_requirement || { requirement_type: "none", min_score: 0, min_acc: 0 };
      const v = field === "requirement_type" ? value : value === "" ? null : Number(value);
      return { ...d, global_requirement: { ...cur, [field]: v } };
    });
  const gr = draft.global_requirement || { requirement_type: "none", min_score: 0, min_acc: 0 };

  const setSrRange = (field, value) =>
    setDraft((d) => ({ ...d, [field]: value === "" ? null : Number(value) }));

  const handleSave = async () => {
    await onSave(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const released = pool.status === "released";
  const isSite = pool.website_tournament !== false;

  return (
    <div className="space-y-4">
      {/* Pool settings */}
      <div className="rounded-xl border border-border bg-card/40 p-4">
        <h3 className="mb-3 font-heading text-sm font-bold tracking-tight">Pool Settings</h3>
        <div className="flex flex-wrap items-center gap-3">
          <span className={"rounded-full px-2 py-0.5 text-[11px] font-semibold " + (released ? "bg-accent/15 text-accent" : "bg-secondary text-secondary-foreground")}>
            {released ? "Liberado" : "Rascunho"}
          </span>
          {!pool.dan_mode && (
            <>
              <label htmlFor="ws" className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Switch checked={isSite} onCheckedChange={onToggleWebsite} id="ws" /> Torneio do site
              </label>
              <label htmlFor="vis" className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Switch checked={pool.visible === true} onCheckedChange={onToggleVisible} id="vis" /> Visível publicamente
              </label>
              {!isSite && (
                <span className="text-[11px] text-amber-600 dark:text-amber-400">Pool não-site — não pode ser liberado nem publicado.</span>
              )}
            </>
          )}
          <div className="ml-auto flex items-center gap-2">
            {!released && !canRelease && (
              <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                {filledSlots}/{slotCount} slots preenchidos
              </span>
            )}
            <button
              onClick={onToggleRelease}
              disabled={(!released && !canRelease) || (!isSite && !released)}
              title={!released && !canRelease ? "Preencha todos os slots para liberar" : !isSite && !released ? "Pools não-site não podem ser liberados" : ""}
              className={"inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50 " + (released ? "bg-accent/15 text-accent" : "bg-primary text-primary-foreground")}
            >
              {released ? <Check className="h-4 w-4" /> : <Rocket className="h-4 w-4" />} {released ? "Liberado" : "Liberar"}
            </button>
            <button onClick={onDelete} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Apagar
            </button>
          </div>
        </div>
      </div>

      {pool.dan_mode && (
        <div className="rounded-xl border border-border bg-card/40 p-4">
          <h3 className="mb-1 font-heading text-sm font-bold tracking-tight">Requisito global</h3>
          <p className="mb-3 text-[11px] text-muted-foreground">Aplica a todos os mapas sem requisito próprio. Editar um mapa individual sobrescreve este valor para ele.</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <select
              value={gr.requirement_type || "none"}
              onChange={(e) => setGlobalReq("requirement_type", e.target.value)}
              className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs"
            >
              {REQ_TYPES.map((rt) => (
                <option key={rt.id} value={rt.id}>{rt.label}</option>
              ))}
            </select>
            {(gr.requirement_type === "min_score" || gr.requirement_type === "min_score_acc") && (
              <input
                type="number"
                min="0"
                step="10000"
                value={gr.min_score ?? ""}
                onChange={(e) => setGlobalReq("min_score", e.target.value)}
                placeholder="Score mínimo"
                className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs tabular-nums"
              />
            )}
            {gr.requirement_type === "min_score_acc" && (
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={gr.min_acc ?? ""}
                onChange={(e) => setGlobalReq("min_acc", e.target.value)}
                placeholder="Acc mín (%)"
                className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs tabular-nums"
              />
            )}
          </div>
        </div>
      )}

      {pool.dan_mode && (
        <div className="rounded-xl border border-border bg-card/40 p-4">
          <h3 className="mb-1 font-heading text-sm font-bold tracking-tight">Faixa de SR</h3>
          <p className="mb-3 text-[11px] text-muted-foreground">Mapas importados fora dessa faixa vão para o final da lista de sugestões e recebem um aviso. Deixe em branco para não limitar.</p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.1"
              min="0"
              value={draft.sr_min ?? ""}
              onChange={(e) => setSrRange("sr_min", e.target.value)}
              placeholder="SR mín"
              className="w-28 rounded-md border border-input bg-background px-2 py-1.5 text-xs tabular-nums"
            />
            <span className="text-muted-foreground">—</span>
            <input
              type="number"
              step="0.1"
              min="0"
              value={draft.sr_max ?? ""}
              onChange={(e) => setSrRange("sr_max", e.target.value)}
              placeholder="SR máx"
              className="w-28 rounded-md border border-input bg-background px-2 py-1.5 text-xs tabular-nums"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Skillsets + slot counts */}
        <div className="rounded-xl border border-border bg-card/40 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold tracking-tight">Skillset Pooling</h3>
            {!pool.dan_mode && (
              <button onClick={addSkillset} className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-secondary">
                <Plus className="h-3 w-3" /> Skillset
              </button>
            )}
          </div>
          <div className="space-y-2">
            {draft.skillsets.map((s, idx) => (
              <div key={idx} className="grid grid-cols-[20px_60px_100px_1fr_60px_28px] items-center gap-1.5">
                <div className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => moveSkillset(idx, -1)}
                    disabled={idx === 0}
                    title="Subir"
                    className="rounded text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-30"
                  >
                    <ChevronUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSkillset(idx, 1)}
                    disabled={idx === draft.skillsets.length - 1}
                    title="Descer"
                    className="rounded text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-30"
                  >
                    <ChevronDown className="h-3 w-3" />
                  </button>
                </div>
                <input
                  value={s.id}
                  onChange={(e) => updateSkillset(idx, "id", e.target.value.toUpperCase())}
                  placeholder="ID"
                  disabled={pool.dan_mode}
                  className="rounded border border-input bg-background px-1.5 py-1 font-mono text-[11px] disabled:opacity-60"
                />
                <input
                  value={s.name}
                  onChange={(e) => updateSkillset(idx, "name", e.target.value)}
                  placeholder="Nome"
                  disabled={pool.dan_mode}
                  className="rounded border border-input bg-background px-1.5 py-1 text-[11px] disabled:opacity-60"
                />
                <input
                  value={s.description}
                  onChange={(e) => updateSkillset(idx, "description", e.target.value)}
                  placeholder="Descrição"
                  disabled={pool.dan_mode}
                  className="rounded border border-input bg-background px-1.5 py-1 text-[11px] disabled:opacity-60"
                />
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={draft.slot_counts?.[s.id] ?? 0}
                  onChange={(e) => setSlotCount(s.id, e.target.value)}
                  title="Quantos slots dessa skillset no master pool"
                  className="rounded border border-input bg-background px-1.5 py-1 text-right font-mono text-[11px]"
                />
                {!pool.dan_mode && (
                  <button onClick={() => removeSkillset(idx)} className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
            {draft.skillsets.length === 0 && (
              <p className="text-xs text-muted-foreground">Nenhum skillset. Adicione um para começar.</p>
            )}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Use as setas para reordenar — a ordem aqui é a ordem dos slots no assembly.
            O número à direita define quantos slots (<span className="font-mono">ID1, ID2…</span>) dessa skillset aparecem no assembly do Master Pool.
          </p>
        </div>

        {/* Enabled mods */}
        <div className="rounded-xl border border-border bg-card/40 p-4">
          <h3 className="mb-3 font-heading text-sm font-bold tracking-tight">Enabled Mods</h3>
          <div className="grid grid-cols-5 gap-2">
            {DEFAULT_MODS.map((m) => {
              const on = draft.enabled_mods.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMod(m)}
                  className={
                    "rounded-md border px-2 py-1.5 font-mono text-[11px] font-semibold transition-colors " +
                    (on ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:bg-secondary")
                  }
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>

        {/* Staff */}
        <div className="rounded-xl border border-border bg-card/40 p-4">
          <h3 className="mb-2 font-heading text-sm font-bold tracking-tight">Mappool Staff</h3>
          <p className="mb-2 text-[11px] text-muted-foreground">Um usuário por linha.</p>
          <textarea
            defaultValue={draft.staff.join("\n")}
            onChange={(e) => setList("staff", e.target.value)}
            rows={5}
            className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs"
          />
        </div>

        {/* Playtesters */}
        <div className="rounded-xl border border-border bg-card/40 p-4">
          <h3 className="mb-2 font-heading text-sm font-bold tracking-tight">Playtesters</h3>
          <p className="mb-2 text-[11px] text-muted-foreground">Um usuário por linha.</p>
          <textarea
            defaultValue={draft.playtesters.join("\n")}
            onChange={(e) => setList("playtesters", e.target.value)}
            rows={5}
            className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? "Salvo" : "Salvar config"}
        </button>
      </div>
    </div>
  );
}