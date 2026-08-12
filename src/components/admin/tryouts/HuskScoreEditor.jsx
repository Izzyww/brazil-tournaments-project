import { useMemo, useState } from "react";
import { Loader2, Save, Trash2, Plus, AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  recomputeAll,
  recomputePool,
  findMissing,
  zeroFillMissing,
  poolPlayerNames,
} from "@/lib/tryoutRanking";

// Deep clone helper that survives JSON (the husk data is plain JSON).
const clone = (x) => JSON.parse(JSON.stringify(x));

export default function HuskScoreEditor({ husk, api, onSaved }) {
  const data = husk.data || {};
  const pools = data.pools || [];
  const [draft, setDraft] = useState(() => clone(data));
  const [poolIdx, setPoolIdx] = useState(0);
  const [mapLabel, setMapLabel] = useState(() => (pools[0]?.maps?.[0]?.label || ""));
  const [newName, setNewName] = useState("");
  const [newScore, setNewScore] = useState("");
  const [saving, setSaving] = useState(false);
  const [patch, setPatch] = useState({}); // mapLabel -> { [name]: score } staged edits

  const pool = draft.pools?.[poolIdx];
  const map = useMemo(() => (pool?.maps || []).find((m) => m.label === mapLabel) || null, [pool, mapLabel]);

  const missing = useMemo(() => (pool ? findMissing(pool) : []), [pool, draft]);

  const stageScore = (name, value) =>
    setPatch((p) => ({ ...p, [mapLabel]: { ...(p[mapLabel] || {}), [name]: value } }));

  const commit = () => {
    // apply staged edits to the draft map's players
    if (map && patch[mapLabel]) {
      for (const p of (map.players || [])) {
        const v = patch[mapLabel][p.name];
        if (v !== undefined) p.score = Number(v) || 0;
      }
      recomputePool(pool);
      recomputeAll(draft);
    }
    setPatch((p) => { const n = { ...p }; delete n[mapLabel]; return n; });
  };

  const removePlayer = (name) => {
    if (!map) return;
    map.players = (map.players || []).filter((p) => p.name !== name);
    recomputePool(pool);
    recomputeAll(draft);
    setPatch((p) => { const m = { ...(p[mapLabel] || {}) }; delete m[name]; const n = { ...p }; n[mapLabel] = m; return n; });
  };

  const addPlayer = () => {
    if (!map || !newName) return;
    const exists = (map.players || []).some((p) => p.name === newName);
    if (!exists) {
      map.players = [...(map.players || []), { name: newName, score: Number(newScore) || 0 }];
      recomputePool(pool);
      recomputeAll(draft);
    }
    setNewName("");
    setNewScore("");
  };

  const zeroAll = () => {
    if (!pool) return;
    zeroFillMissing(pool);
    recomputeAll(draft);
    setPatch({});
  };

  const save = async () => {
    commit();
    setSaving(true);
    try {
      recomputeAll(draft);
      await api("updateTryoutData", { id: husk.id, data: draft });
      onSaved();
    } catch {
      alert("Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  if (!pools.length) {
    return <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Sem dados.</div>;
  }

  const allPlayers = pool ? poolPlayerNames(pool) : [];
  const dirty = Object.keys(patch).length > 0;

  return (
    <div className="space-y-4">
      {/* Missing scores banner */}
      {missing.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4">
          <div className="flex items-center gap-2 text-sm">
            <AlertTriangle className="h-4 w-4 text-primary" />
            <span className="font-medium">{missing.length} score(s) faltando</span>
            <span className="text-xs text-muted-foreground">
              {Array.from(new Set(missing.map((m) => m.name))).length} jogador(es) sem score em {Array.from(new Set(missing.map((m) => m.map.label))).length} mapa(s).
            </span>
          </div>
          <button onClick={zeroAll} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:bg-secondary">
            Zerar faltantes (0)
          </button>
        </div>
      )}
      {missing.length === 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/5 p-3 text-sm text-accent">
          <CheckCircle2 className="h-4 w-4" /> Todos os jogadores têm score em todos os mapas.
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card/60 p-5 backdrop-blur">
        {/* Selectors */}
        <div className="flex flex-wrap items-end gap-3">
          {pools.length > 1 && (
            <div>
              <label className="text-[11px] text-muted-foreground">Pool</label>
              <select value={poolIdx} onChange={(e) => { commit(); setPoolIdx(Number(e.target.value)); setMapLabel(draft.pools[Number(e.target.value)].maps?.[0]?.label || ""); setPatch({}); }}
                className="mt-0.5 w-40 rounded-md border border-input bg-background px-2.5 py-2 text-sm">
                {pools.map((p, i) => <option key={i} value={i}>{p.label || `Pool ${i + 1}`}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="text-[11px] text-muted-foreground">Mapa</label>
            <select value={mapLabel} onChange={(e) => { commit(); setMapLabel(e.target.value); setPatch({}); }}
              className="mt-0.5 w-40 rounded-md border border-input bg-background px-2.5 py-2 text-sm">
              {(pool?.maps || []).map((m) => <option key={m.label} value={m.label}>{m.label}</option>)}
            </select>
          </div>
          <div className="ml-auto text-xs text-muted-foreground">
            {allPlayers.length} jogadores neste pool
          </div>
        </div>

        {/* Editable scores for the selected map */}
        {map && (
          <div className="mt-4 overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-secondary/40 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-semibold">#</th>
                  <th className="px-3 py-2 font-semibold">Jogador</th>
                  <th className="px-3 py-2 text-right font-semibold">Score</th>
                  <th className="px-3 py-2 text-right font-semibold">Max%</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {(map.players || []).map((p) => {
                  const v = patch[mapLabel]?.[p.name] ?? p.score;
                  return (
                    <tr key={p.name} className="border-t border-border/50">
                      <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{p.rank}</td>
                      <td className="px-3 py-2 font-medium">{p.name}</td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          value={v ?? ""}
                          onChange={(e) => stageScore(p.name, e.target.value)}
                          className="w-32 rounded-md border border-input bg-background px-2 py-1 text-right font-mono text-sm"
                        />
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs text-muted-foreground">
                        {p.maxpct != null ? p.maxpct : "—"}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button onClick={() => removePlayer(p.name)} className="rounded-md p-1.5 text-muted-foreground hover:text-destructive" aria-label="Remover score">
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

        {/* Add player */}
        {map && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nome do jogador"
              className="w-44 rounded-md border border-input bg-background px-2.5 py-1.5 text-xs" />
            <input value={newScore} onChange={(e) => setNewScore(e.target.value)} type="number" placeholder="Score"
              className="w-28 rounded-md border border-input bg-background px-2.5 py-1.5 text-xs" />
            <button onClick={addPlayer} disabled={!newName}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary disabled:opacity-50">
              <Plus className="h-3.5 w-3.5" /> Adicionar score
            </button>
            <span className="text-xs text-muted-foreground">para {mapLabel}</span>
          </div>
        )}

        {/* Save */}
        <div className="mt-4 flex items-center gap-3 border-t border-border pt-4">
          <button onClick={save} disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar alterações
          </button>
          {dirty && <span className="text-xs text-primary">Alterações não salvas neste mapa.</span>}
          <span className="ml-auto text-xs text-muted-foreground">O ranking é recalculado por média ao salvar.</span>
        </div>
      </div>
    </div>
  );
}