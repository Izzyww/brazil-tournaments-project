import { useEffect, useState, useCallback } from "react";
import { Loader2, Plus, Trash2, Eye, EyeOff, Check, X } from "lucide-react";
import { base44 } from "@/api/base44Client";

const TZ = "America/Sao_Paulo";
const WD = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

function fmtDateBr(dateStr) {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr + "T12:00:00");
    return `${WD[d.getDay()]}, ${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;
  } catch {
    return dateStr;
  }
}

// Admin scheduling: create "weeks" (Schedules) bound to pool(s) + dates, then
// add inline-editable lobby rows inside each week. Lobbies inherit their pool
// from the week, so the public side just groups by week.
export default function AdminSchedule({ api }) {
  const [pools, setPools] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [lobbies, setLobbies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [sForm, setSForm] = useState({ label: "", poolIds: [], dates: [], day1Letter: "A", day2Letter: "B", customLetter: "X" });
  const [newDate, setNewDate] = useState("");
  const [lForm, setLForm] = useState({ lobby_id: "", date: "", time: "15:00", referee: "", capacity: "" });
  const [busy, setBusy] = useState(false);

  const loadPools = async () => setPools((await base44.entities.Mappool.list("-created_date", 50)) || []);
  const loadSchedules = useCallback(async () => setSchedules((await base44.entities.Schedule.list("order", 50)) || []), []);
  const loadLobbies = useCallback(async () => {
    setLoading(true);
    try {
      setLobbies((await base44.entities.ScheduleLobby.list("scheduled_date", 300)) || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await loadPools();
      await loadSchedules();
      await loadLobbies();
    })();
    const u1 = base44.entities.ScheduleLobby.subscribe(loadLobbies);
    const u2 = base44.entities.Schedule.subscribe(loadSchedules);
    return () => { u1?.(); u2?.(); };
  }, [loadLobbies, loadSchedules]);

  const poolsById = Object.fromEntries((pools || []).map((p) => [p.id, p]));
  const activeSchedule = schedules.find((s) => s.id === activeId) || null;
  const activeLobbies = lobbies
    .filter((l) => l.schedule_id === activeId)
    .sort((a, b) => new Date(a.scheduled_date) - new Date(b.scheduled_date));

  // Prefill the custom-lobby ID (e.g. X1, X2…) when a week is opened.
  useEffect(() => {
    if (!activeSchedule) return;
    const custom = (activeSchedule.letters?.custom || "X").charAt(0).toUpperCase();
    const used = activeLobbies.filter((l) => (l.lobby_id || "").startsWith(custom) && /^\d+$/.test((l.lobby_id || "").slice(custom.length))).length;
    setLForm((f) => ({ ...f, lobby_id: `${custom}${used + 1}`, date: activeSchedule.dates?.[0] || f.date }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, activeLobbies.length]);

  const suggestedLabel = () => {
    const nums = sForm.poolIds.map((id) => poolsById[id]?.pool_number).filter((n) => n != null).sort();
    return nums.length ? "Week " + nums.join(" & ") : "";
  };

  const togglePool = (id) =>
    setSForm((f) => ({ ...f, poolIds: f.poolIds.includes(id) ? f.poolIds.filter((x) => x !== id) : [...f.poolIds, id] }));

  const addDate = () => { if (newDate && !sForm.dates.includes(newDate)) setSForm((f) => ({ ...f, dates: [...f.dates, newDate].sort() })); setNewDate(""); };
  const removeDate = (d) => setSForm((f) => ({ ...f, dates: f.dates.filter((x) => x !== d) }));

  const createSchedule = async () => {
    if (!sForm.label || sForm.poolIds.length === 0 || sForm.dates.length === 0) return;
    setBusy(true);
    try {
      const nums = sForm.poolIds.map((id) => poolsById[id]?.pool_number).filter((n) => n != null).sort();
      const letters = {
        day1: (sForm.day1Letter || "A").charAt(0).toUpperCase(),
        day2: (sForm.day2Letter || "B").charAt(0).toUpperCase(),
        custom: (sForm.customLetter || "X").charAt(0).toUpperCase(),
      };
      const pool1 = poolsById[sForm.poolIds[0]];
      await api("createScheduleFull", {
        label: sForm.label,
        mappool_ids: sForm.poolIds,
        pool_label: nums.join(" & ") || "?",
        dates: [...sForm.dates].sort(),
        order: schedules.length,
        letters,
        pool_number: pool1?.pool_number || 1,
      });
      setSForm({ label: "", poolIds: [], dates: [], day1Letter: "A", day2Letter: "B", customLetter: "X" });
      setCreating(false);
      await loadSchedules();
      await loadLobbies();
    } finally {
      setBusy(false);
    }
  };

  const togglePublishSchedule = async (s) => api("updateSchedule", { id: s.id, data: { published: !s.published } });

  const deleteSchedule = async (s) => {
    if (!window.confirm(`Apagar a semana "${s.label}"? Todos os lobbies dentro dela também serão removidos.`)) return;
    setBusy(true);
    try {
      const children = lobbies.filter((l) => l.schedule_id === s.id);
      for (const l of children) await api("deleteLobby", { id: l.id });
      await api("deleteSchedule", { id: s.id });
      if (activeId === s.id) setActiveId(null);
      await loadSchedules();
    } finally {
      setBusy(false);
    }
  };

  const addLobby = async () => {
    if (!activeSchedule || !lForm.lobby_id || !lForm.date || !lForm.time) return;
    const ids = activeSchedule.mappool_ids || [];
    const pool1 = poolsById[ids[0]];
    setBusy(true);
    try {
      await api("createLobby", {
        data: {
          schedule_id: activeSchedule.id,
          lobby_id: lForm.lobby_id,
          mappool_id: ids[0] || "",
          mappool_id_2: ids.length > 1 ? ids[1] : "",
          pool_number: pool1?.pool_number || 1,
          both_pools: ids.length > 1,
          scheduled_date: new Date(`${lForm.date}T${lForm.time}:00`).toISOString(),
          referee: lForm.referee,
          capacity: lForm.capacity ? Number(lForm.capacity) : null,
          status: "scheduled",
          players: [],
          published: false,
        },
      });
      setLForm({ lobby_id: "", date: activeSchedule.dates?.[0] || "", time: "15:00", referee: "", capacity: "" });
    } finally {
      setBusy(false);
    }
  };

  const updateLobby = async (id, data) => api("updateLobby", { id, data });
  const setLobbyDateTime = async (l, date, time) => {
    if (!date || !time) return;
    await updateLobby(l.id, { scheduled_date: new Date(`${date}T${time}:00`).toISOString() });
  };
  const togglePublishLobby = (l) => updateLobby(l.id, { published: !l.published });
  const markPlayed = (l) => updateLobby(l.id, { status: l.status === "played" ? "scheduled" : "played" });
  const deleteLobby = async (l) => {
    if (window.confirm(`Remover lobby ${l.lobby_id}?`)) await api("deleteLobby", { id: l.id });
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
          Crie uma <strong>semana</strong> (escolha os pools + datas), depois adicione lobbies dentro dela.
        </p>
        <button
          onClick={() => setCreating((c) => !c)}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="h-4 w-4" /> Nova semana
        </button>
      </div>

      {creating && (
        <div className="space-y-3 rounded-2xl border border-primary/40 bg-primary/5 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome da semana">
              <input
                value={sForm.label}
                onChange={(e) => setSForm({ ...sForm, label: e.target.value })}
                placeholder={suggestedLabel() || "Week 1"}
                className="inp"
              />
            </Field>
            <Field label="Pools (selecione 1 ou mais)">
              <div className="mt-1 flex flex-wrap gap-1.5">
                {(pools || []).map((p) => {
                  const on = sForm.poolIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => togglePool(p.id)}
                      className={"rounded-md border px-2.5 py-1.5 text-xs font-semibold " + (on ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-secondary")}
                    >
                      {p.name}
                    </button>
                  );
                })}
                {(!pools || pools.length === 0) && <span className="text-xs text-muted-foreground">Nenhum pool criado.</span>}
              </div>
            </Field>
          </div>

          <Field label="Datas (fim de semana, etc.)">
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {sForm.dates.map((d) => (
                <span key={d} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">
                  {fmtDateBr(d)}
                  <button onClick={() => removeDate(d)} className="text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></button>
                </span>
              ))}
              <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="inp w-40" />
              <button onClick={addDate} className="rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-secondary"><Plus className="h-3.5 w-3.5" /></button>
            </div>
          </Field>

          <Field label="Letras dos IDs">
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Dia 1</span>
              <input maxLength={1} value={sForm.day1Letter} onChange={(e) => setSForm({ ...sForm, day1Letter: e.target.value.toUpperCase() })} className="inp w-12 text-center font-mono" />
              <span>Dia 2</span>
              <input maxLength={1} value={sForm.day2Letter} onChange={(e) => setSForm({ ...sForm, day2Letter: e.target.value.toUpperCase() })} className="inp w-12 text-center font-mono" />
              <span>Custom</span>
              <input maxLength={1} value={sForm.customLetter} onChange={(e) => setSForm({ ...sForm, customLetter: e.target.value.toUpperCase() })} className="inp w-12 text-center font-mono" />
            </div>
          </Field>

          <div className="flex gap-2">
            <button
              onClick={createSchedule}
              disabled={busy || !sForm.label || sForm.poolIds.length === 0 || sForm.dates.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              <Check className="h-4 w-4" /> Criar semana
            </button>
            <button onClick={() => setCreating(false)} className="rounded-md border border-border px-4 py-2 text-sm hover:bg-secondary">Cancelar</button>
          </div>
        </div>
      )}

      {/* Weeks list */}
      <div className="grid gap-2 sm:grid-cols-2">
        {schedules.length === 0 && !creating && (
          <div className="col-span-full rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhuma semana criada ainda.
          </div>
        )}
        {schedules.map((s) => {
          const count = lobbies.filter((l) => l.schedule_id === s.id).length;
          const played = lobbies.filter((l) => l.schedule_id === s.id && l.status === "played").length;
          const active = s.id === activeId;
          return (
            <div
              key={s.id}
              className={"rounded-xl border p-3 transition-colors " + (active ? "border-primary bg-primary/5" : "border-border bg-background hover:bg-secondary/30")}
            >
              <button onClick={() => setActiveId(active ? null : s.id)} className="block w-full text-left">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-bold text-primary">Pool {s.pool_label}</span>
                  {s.published ? (
                    <span className="inline-flex items-center gap-1 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent"><Eye className="h-3 w-3" /> público</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"><EyeOff className="h-3 w-3" /> oculto</span>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">{played}/{count} jogados</span>
                </div>
                <div className="mt-1 font-heading text-base font-bold">{s.label}</div>
                <div className="text-xs text-muted-foreground">{(s.dates || []).map(fmtDateBr).join(" · ")}</div>
              </button>
              <div className="mt-2 flex items-center gap-1 border-t border-border/60 pt-2">
                <button onClick={() => togglePublishSchedule(s)} className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary" title={s.published ? "Ocultar semana" : "Publicar semana"}>
                  {s.published ? <Eye className="h-4 w-4 text-accent" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <button onClick={() => deleteSchedule(s)} className="rounded-md p-1.5 text-muted-foreground hover:text-destructive" title="Apagar semana">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Lobbies inside the active week */}
      {activeSchedule && (
        <div className="space-y-3 rounded-2xl border border-border bg-card/40 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-sm font-extrabold tracking-tight">Lobbies — {activeSchedule.label}</h3>
            <span className="text-xs text-muted-foreground">Pool {activeSchedule.pool_label} · herda do week</span>
          </div>

          {/* Add lobby row */}
          <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-background p-3">
            <Field label="ID">
              <input value={lForm.lobby_id} onChange={(e) => setLForm({ ...lForm, lobby_id: e.target.value })} placeholder="W1" className="inp w-20" />
            </Field>
            <Field label="Data">
              <input type="date" value={lForm.date} onChange={(e) => setLForm({ ...lForm, date: e.target.value })} className="inp w-40" />
            </Field>
            <Field label="Hora">
              <input type="time" value={lForm.time} onChange={(e) => setLForm({ ...lForm, time: e.target.value })} className="inp w-24" />
            </Field>
            <Field label="Juiz">
              <input value={lForm.referee} onChange={(e) => setLForm({ ...lForm, referee: e.target.value })} placeholder="—" className="inp w-32" />
            </Field>
            <Field label="Cap.">
              <input type="number" min="0" value={lForm.capacity} onChange={(e) => setLForm({ ...lForm, capacity: e.target.value })} className="inp w-16" />
            </Field>
            <button
              onClick={addLobby}
              disabled={busy || !lForm.lobby_id || !lForm.date || !lForm.time}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              <Plus className="h-4 w-4" /> Adicionar lobby
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : activeLobbies.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Nenhum lobby nesta semana ainda.</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-background">
              <table className="w-full border-collapse text-xs">
                <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-2 py-1.5">ID</th>
                    <th className="px-2 py-1.5">Data</th>
                    <th className="px-2 py-1.5">Hora</th>
                    <th className="px-2 py-1.5">Juiz</th>
                    <th className="px-2 py-1.5">Cap.</th>
                    <th className="px-2 py-1.5">Jogadores</th>
                    <th className="px-2 py-1.5 text-right"></th>
                  </tr>
                </thead>
                <tbody>
                  {activeLobbies.map((l) => {
                    const d = l.scheduled_date ? new Date(l.scheduled_date) : null;
                    const dateStr = d ? d.toLocaleDateString("en-CA", { timeZone: TZ }) : "";
                    const timeStr = d ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }) : "";
                    return (
                      <tr key={l.id} className={"border-t border-border/50 " + (l.status === "played" ? "opacity-50" : "")}>
                        <td className="px-2 py-1.5">
                          <input
                            defaultValue={l.lobby_id}
                            onBlur={(e) => e.target.value !== l.lobby_id && updateLobby(l.id, { lobby_id: e.target.value })}
                            className="w-16 rounded border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs font-semibold hover:border-border focus:border-input focus:bg-background"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="date"
                            value={dateStr}
                            onChange={(e) => setLobbyDateTime(l, e.target.value, timeStr || "15:00")}
                            className="w-32 rounded border border-transparent bg-transparent px-1.5 py-1 text-xs hover:border-border focus:border-input focus:bg-background"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="time"
                            value={timeStr}
                            onChange={(e) => setLobbyDateTime(l, dateStr, e.target.value)}
                            className="w-20 rounded border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs hover:border-border focus:border-input focus:bg-background"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            defaultValue={l.referee || ""}
                            onBlur={(e) => e.target.value !== (l.referee || "") && updateLobby(l.id, { referee: e.target.value })}
                            placeholder="—"
                            className="w-28 rounded border border-transparent bg-transparent px-1.5 py-1 text-xs hover:border-border focus:border-input focus:bg-background"
                          />
                        </td>
                        <td className="px-2 py-1.5 text-xs text-muted-foreground">{l.capacity || "—"}</td>
                        <td className="px-2 py-1.5 text-xs">{l.players?.length || 0}</td>
                        <td className="px-2 py-1.5 text-right">
                          <button onClick={() => togglePublishLobby(l)} title={l.published ? "Ocultar contagem" : "Publicar contagem"} className="rounded-md p-1 text-muted-foreground hover:bg-secondary">
                            {l.published ? <Eye className="h-3.5 w-3.5 text-accent" /> : <EyeOff className="h-3.5 w-3.5" />}
                          </button>
                          <button onClick={() => markPlayed(l)} title={l.status === "played" ? "Desmarcar jogado" : "Marcar jogado"} className="rounded-md p-1 text-muted-foreground hover:bg-secondary">
                            <Check className={"h-3.5 w-3.5 " + (l.status === "played" ? "text-accent" : "opacity-40")} />
                          </button>
                          <button onClick={() => deleteLobby(l)} title="Remover lobby" className="rounded-md p-1 text-muted-foreground hover:text-destructive">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <style>{`.inp{margin-top:.25rem;width:100%;border-radius:.375rem;border:1px solid hsl(var(--input));background:hsl(var(--background));padding:.5rem .75rem;font-size:.875rem}`}</style>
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