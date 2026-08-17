import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, Globe, GlobeLock, Medal } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Switch } from "@/components/ui/switch";

// Manage Dan tiers (difficulty levels for the dans system). Each dan has a
// number (higher = harder), a display name, a rank cutoff that unlocks it for
// players, and a published flag. Dan-mode mappools attach to a dan via dan_id.
export default function AdminDans({ api }) {
  const [dans, setDans] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ number: "", name: "", rank_cutoff: "1000000" });
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const res = await base44.entities.Dan.list("number", 50);
      setDans(Array.isArray(res) ? res : []);
    } catch {
      setDans([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createDan = async () => {
    const n = Number(form.number);
    if (!n) {
      alert("Informe o número do dan.");
      return;
    }
    setCreating(true);
    try {
      await api("createDan", {
        data: {
          number: n,
          name: form.name || `Dan #${n}`,
          rank_cutoff: Number(form.rank_cutoff) || 1000000,
          published: false,
        },
      });
      setForm({ number: "", name: "", rank_cutoff: "1000000" });
      setShowNew(false);
      load();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao criar dan.");
    } finally {
      setCreating(false);
    }
  };

  const saveField = async (id, patch) => {
    try {
      await api("updateDan", { id, data: patch });
      load();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao atualizar dan.");
    }
  };

  const remove = async (d) => {
    if (!confirm(`Excluir ${d.name}? Os pools de dan associados não serão removidos.`)) return;
    try {
      await api("deleteDan", { id: d.id });
      load();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao excluir.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-xl font-extrabold tracking-tight">Dans</h2>
          <p className="text-sm text-muted-foreground">
            Níveis de dificuldade do sistema de dans. Cada dan agrupa pools por skillset e desbloqueia por rank.
          </p>
        </div>
        <button
          onClick={() => setShowNew((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-secondary"
        >
          <Plus className="h-4 w-4" /> Novo dan
        </button>
      </div>

      {showNew && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-dashed border-border bg-secondary/30 p-4">
          <div>
            <label className="text-[11px] text-muted-foreground">Número</label>
            <input
              type="number"
              min="1"
              value={form.number}
              onChange={(e) => setForm((p) => ({ ...p, number: e.target.value }))}
              placeholder="1"
              className="mt-0.5 w-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">Nome</label>
            <input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Dan #1"
              className="mt-0.5 w-40 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">Rank máx. (desbloqueia se rank ≤)</label>
            <input
              type="number"
              min="0"
              value={form.rank_cutoff}
              onChange={(e) => setForm((p) => ({ ...p, rank_cutoff: e.target.value }))}
              className="mt-0.5 w-32 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <button
            onClick={createDan}
            disabled={creating || !form.number}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar
          </button>
        </div>
      )}

      {dans === null ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : dans.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          Nenhum dan ainda. Crie um para começar a montar pools de dan.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {dans.map((d) => (
            <DanCard key={d.id} d={d} onSave={saveField} onDelete={remove} />
          ))}
        </div>
      )}
    </div>
  );
}

function DanCard({ d, onSave, onDelete }) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-card/60 p-5 backdrop-blur">
      <div className="flex items-start justify-between">
        <div className="flex h-14 w-20 items-center justify-center rounded-lg border border-border bg-background font-heading text-2xl font-extrabold">
          {d.number}
        </div>
        <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Switch
            checked={!!d.published}
            onCheckedChange={(v) => onSave(d.id, { published: v })}
          />
          {d.published ? (
            <span className="inline-flex items-center gap-1 text-accent"><Globe className="h-3.5 w-3.5" /> Público</span>
          ) : (
            <span className="inline-flex items-center gap-1"><GlobeLock className="h-3.5 w-3.5" /> Oculto</span>
          )}
        </label>
      </div>

      <div className="mt-4">
        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <Medal className="h-4 w-4 text-primary" /> {d.name}
        </div>
        <div className="mt-2">
          <label className="text-[11px] text-muted-foreground">Nome</label>
          <input
            value={d.name || ""}
            onChange={(e) => onSave(d.id, { name: e.target.value })}
            className="mt-0.5 w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
          />
        </div>
        <div className="mt-2">
          <label className="text-[11px] text-muted-foreground">Rank máx. (≤)</label>
          <input
            type="number"
            min="0"
            value={d.rank_cutoff ?? 1000000}
            onChange={(e) => onSave(d.id, { rank_cutoff: Number(e.target.value) })}
            className="mt-0.5 w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
        <span className="text-xs text-muted-foreground">Pools de dan se vinculam aqui.</span>
        <button
          onClick={() => onDelete(d)}
          className="rounded-md p-1.5 text-muted-foreground hover:text-destructive"
          aria-label="Excluir"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}