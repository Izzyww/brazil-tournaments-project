import { useEffect, useState } from "react";
import { Plus, Trash2, Loader2, Shield } from "lucide-react";
import { Image } from "@/components/ui/image";

const ROLES = [
  { id: "admin", label: "Admin", desc: "Acesso total" },
  { id: "news", label: "News", desc: "Notícias" },
  { id: "pooler", label: "Pooler", desc: "Mappool (sem cálculo/agenda)" },
  { id: "ref", label: "Ref", desc: "Agendamento" },
];

export default function AdminUsers({ api }) {
  const [rows, setRows] = useState(null);
  const [osuId, setOsuId] = useState("");
  const [adding, setAdding] = useState(false);
  const [savingId, setSavingId] = useState(null);

  const load = async () => {
    try {
      const r = await api("listStaff");
      setRows(r.data?.rows || []);
    } catch {
      setRows([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const add = async () => {
    const raw = osuId.trim();
    if (!raw) return;
    setAdding(true);
    try {
      await api("addStaff", { osu_id: raw, roles: ["news"] });
      setOsuId("");
      load();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao adicionar.");
    } finally {
      setAdding(false);
    }
  };

  const toggleRole = async (row, role) => {
    const has = (row.roles || []).includes(role);
    const next = has ? (row.roles || []).filter((r) => r !== role) : [...(row.roles || []), role];
    setSavingId(row.id);
    try {
      await api("updateStaff", { id: row.id, roles: next });
      load();
    } catch {
      alert("Falha ao atualizar.");
    } finally {
      setSavingId(null);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Remover ${row.username || row.osu_user_id} da equipe?`)) return;
    try {
      await api("removeStaff", { id: row.id });
      load();
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="space-y-6">
      {/* Add by osu! id */}
      <div className="rounded-2xl border border-border bg-card/60 p-5 backdrop-blur">
        <h3 className="font-heading text-sm font-bold tracking-tight">Adicionar membro da equipe</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Cole o <span className="font-mono">user id</span> ou o nome de usuário do osu! do jogador. Ele será buscado no osu! e começa com o cargo <strong>news</strong> — ajuste os cargos abaixo depois.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            value={osuId}
            onChange={(e) => setOsuId(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") add(); }}
            placeholder="ex: 15225729 ou Exxotl"
            className="w-44 rounded-md border border-input bg-background px-3 py-2 font-mono text-sm"
          />
          <button
            onClick={add}
            disabled={adding || !osuId.trim()}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Adicionar
          </button>
        </div>
      </div>

      {/* Staff list */}
      {rows === null ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          Nenhum membro da equipe ainda.
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.id} className="rounded-2xl border border-border bg-card/60 p-4 backdrop-blur">
              <div className="flex items-center gap-3">
                {row.avatar_url ? (
                  <Image src={row.avatar_url} alt={row.username || ""} className="h-10 w-10 rounded-full" fittingType="fill" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
                    <Shield className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate font-heading text-sm font-bold">{row.username || "—"}</div>
                  <div className="truncate font-mono text-xs text-muted-foreground">{row.osu_user_id}</div>
                </div>
                <button
                  onClick={() => remove(row)}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  aria-label="Remover"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {ROLES.map((r) => {
                  const on = (row.roles || []).includes(r.id);
                  const busy = savingId === row.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      disabled={busy}
                      onClick={() => toggleRole(row, r.id)}
                      title={r.desc}
                      className={
                        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 " +
                        (on
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground")
                      }
                    >
                      {r.label}
                      {on && <span className="text-[10px]">✓</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        O super-admin (id <span className="font-mono">15225729</span>) sempre tem acesso total, mesmo sem estar na lista.
      </p>
    </div>
  );
}