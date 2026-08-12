import { useEffect, useState, useCallback } from "react";
import { Loader2, Plus, Trash2, Eye, EyeOff, Flag, Pencil, X, Check } from "lucide-react";
import { base44 } from "@/api/base44Client";

const TZ = "America/Sao_Paulo";
const toLocalInput = (iso) => {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    const z = new Date(d.toLocaleString("en-US", { timeZone: TZ }));
    const off = new Date(d.toLocaleString("en-US")).getTime() - z.getTime();
    const local = new Date(d.getTime() - off);
    return local.toISOString().slice(0, 16);
  } catch {
    return "";
  }
};

// Admin scheduling manager: create lobbies, set referee/date/pool/both, publish
// (reveal player counts), mark played with osu! match id, delete.
export default function AdminSchedule() {
  const [pools, setPools] = useState(null);
  const [lobbies, setLobbies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    lobby_id: "",
    mappool_id: "",
    mappool_id_2: "",
    pool_number: 1,
    both_pools: false,
    scheduled_date: "",
    referee: "",
    capacity: "",
    comment: "",
    published: false,
  });

  const loadPools = async () => {
    const res = await base44.entities.Mappool.list("-created_date", 50);
    setPools(res || []);
  };
  const loadLobbies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.ScheduleLobby.list("scheduled_date", 200);
      setLobbies(res || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPools();
    loadLobbies();
    const unsub = base44.entities.ScheduleLobby.subscribe(() => loadLobbies());
    return unsub;
  }, [loadLobbies]);

  const poolName = (id) => {
    const p = pools?.find((x) => x.id === id);
    return p ? `${p.name} (Pool ${p.pool_number})` : "—";
  };

  const startNew = () => {
    setEditing("new");
    setForm({
      lobby_id: "",
      mappool_id: pools?.[0]?.id || "",
      mappool_id_2: "",
      pool_number: pools?.[0]?.pool_number || 1,
      both_pools: false,
      scheduled_date: "",
      referee: "",
      capacity: "",
      comment: "",
      published: false,
    });
  };

  const startEdit = (l) => {
    setEditing(l.id);
    setForm({
      lobby_id: l.lobby_id || "",
      mappool_id: l.mappool_id || "",
      mappool_id_2: l.mappool_id_2 || "",
      pool_number: l.pool_number || 1,
      both_pools: !!l.both_pools,
      scheduled_date: toLocalInput(l.scheduled_date),
      referee: l.referee || "",
      capacity: l.capacity || "",
      comment: l.comment || "",
      published: !!l.published,
    });
  };

  const save = async () => {
    const payload = {
      lobby_id: form.lobby_id,
      mappool_id: form.mappool_id,
      mappool_id_2: form.both_pools ? form.mappool_id_2 : "",
      pool_number: Number(form.pool_number) || 1,
      both_pools: form.both_pools,
      scheduled_date: form.scheduled_date ? new Date(form.scheduled_date).toISOString() : undefined,
      referee: form.referee,
      capacity: form.capacity ? Number(form.capacity) : null,
      comment: form.comment,
      published: form.published,
    };
    if (editing === "new") {
      await base44.entities.ScheduleLobby.create({ status: "scheduled", players: [], ...payload });
    } else {
      await base44.entities.ScheduleLobby.update(editing, payload);
    }
    setEditing(null);
  };

  const togglePublish = async (l) => {
    await base44.entities.ScheduleLobby.update(l.id, { published: !l.published });
  };
  const remove = async (l) => {
    if (!window.confirm(`Remover lobby ${l.lobby_id}?`)) return;
    await base44.entities.ScheduleLobby.delete(l.id);
  };

  if (pools === null) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Crie os lobbies do torneio. Libere (olho) para mostrar as inscrições publicamente.
        </p>
        <button
          onClick={startNew}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="h-4 w-4" /> Novo lobby
        </button>
      </div>

      {editing && (
        <div className="space-y-3 rounded-2xl border border-primary/40 bg-primary/5 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Lobby ID">
              <input value={form.lobby_id} onChange={(e) => setForm({ ...form, lobby_id: e.target.value })} placeholder="X2 / W1" className="inp" />
            </Field>
            <Field label="Pool 1 (mappool)">
              <select value={form.mappool_id} onChange={(e) => setForm({ ...form, mappool_id: e.target.value })} className="inp">
                {pools.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Data/hora (Brasília)">
              <input type="datetime-local" value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} className="inp" />
            </Field>
            <Field label="Referee">
              <input value={form.referee} onChange={(e) => setForm({ ...form, referee: e.target.value })} placeholder="username" className="inp" />
            </Field>
            <Field label="Capacidade (opcional)">
              <input type="number" min="0" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="inp" />
            </Field>
            <Field label="Comentário">
              <input value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} className="inp" />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.both_pools} onChange={(e) => setForm({ ...form, both_pools: e.target.checked })} className="h-4 w-4 accent-primary" />
            Lobby cobre ambos os pools
          </label>
          {form.both_pools && (
            <Field label="Pool 2 (mappool)">
              <select value={form.mappool_id_2} onChange={(e) => setForm({ ...form, mappool_id_2: e.target.value })} className="inp">
                <option value="">—</option>
                {pools.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="h-4 w-4 accent-primary" />
            Publicado (mostra contagem de inscrições)
          </label>
          <div className="flex gap-2">
            <button onClick={save} disabled={!form.lobby_id || !form.mappool_id || !form.scheduled_date} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
              <Check className="h-4 w-4" /> Salvar
            </button>
            <button onClick={() => setEditing(null)} className="rounded-md border border-border px-4 py-2 text-sm hover:bg-secondary">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : lobbies.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Nenhum lobby criado.
        </div>
      ) : (
        <div className="space-y-2">
          {lobbies.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background p-3">
              <span className="font-mono text-sm font-semibold">{l.lobby_id}</span>
              <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-secondary-foreground">
                {l.both_pools ? "Pool 1+2" : `Pool ${l.pool_number}`}
              </span>
              <span className="text-xs text-muted-foreground">{poolName(l.mappool_id)}</span>
              <span className="text-xs text-muted-foreground">
                {l.scheduled_date ? new Date(l.scheduled_date).toLocaleString("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—"}
              </span>
              {l.referee && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Flag className="h-3 w-3" />{l.referee}</span>}
              <span className="text-xs text-muted-foreground">{l.players?.length || 0} jogadores</span>
              <div className="ml-auto flex items-center gap-1">
                <button onClick={() => togglePublish(l)} title={l.published ? "Ocultar contagem" : "Publicar contagem"} className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary">
                  {l.published ? <Eye className="h-4 w-4 text-accent" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <button onClick={() => startEdit(l)} title="Editar" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => remove(l)} title="Remover" className="rounded-md p-1.5 text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <style>{`.inp{margin-top:.25rem;width:100%;border-radius:.5rem;border:1px solid hsl(var(--input));background:hsl(var(--background));padding:.5rem .75rem;font-size:.875rem}`}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-[11px] text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}