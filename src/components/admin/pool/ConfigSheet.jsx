import { useEffect, useState } from "react";
import { Plus, Trash2, Save, Check } from "lucide-react";
import { DEFAULT_MODS } from "@/lib/poolDefaults";

// The Config tab: define the skillsets for this pool, how many slot husks each
// skillset gets in the assembly, which mods are enabled, and staff/playtesters.
export default function ConfigSheet({ pool, config, onSave }) {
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

  const toggleMod = (m) => {
    setDraft((d) => {
      const enabled = d.enabled_mods.includes(m);
      return { ...d, enabled_mods: enabled ? d.enabled_mods.filter((x) => x !== m) : [...d.enabled_mods, m] };
    });
  };

  const setList = (field, text) => {
    setDraft((d) => ({ ...d, [field]: text.split("\n").map((s) => s.trim()).filter(Boolean) }));
  };

  const handleSave = async () => {
    await onSave(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Skillsets + slot counts */}
        <div className="rounded-xl border border-border bg-card/40 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold tracking-tight">Skillset Pooling</h3>
            <button onClick={addSkillset} className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-secondary">
              <Plus className="h-3 w-3" /> Skillset
            </button>
          </div>
          <div className="space-y-2">
            {draft.skillsets.map((s, idx) => (
              <div key={idx} className="grid grid-cols-[60px_100px_1fr_60px_28px] items-center gap-1.5">
                <input
                  value={s.id}
                  onChange={(e) => updateSkillset(idx, "id", e.target.value.toUpperCase())}
                  placeholder="ID"
                  className="rounded border border-input bg-background px-1.5 py-1 font-mono text-[11px]"
                />
                <input
                  value={s.name}
                  onChange={(e) => updateSkillset(idx, "name", e.target.value)}
                  placeholder="Nome"
                  className="rounded border border-input bg-background px-1.5 py-1 text-[11px]"
                />
                <input
                  value={s.description}
                  onChange={(e) => updateSkillset(idx, "description", e.target.value)}
                  placeholder="Descrição"
                  className="rounded border border-input bg-background px-1.5 py-1 text-[11px]"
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
                <button onClick={() => removeSkillset(idx)} className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {draft.skillsets.length === 0 && (
              <p className="text-xs text-muted-foreground">Nenhum skillset. Adicione um para começar.</p>
            )}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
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