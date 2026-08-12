import { useEffect, useState, useMemo } from "react";
import { Loader2, Plus, Rocket, Pencil, Check, Trash2, ChevronDown } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import SuggestionInbox from "./pool/SuggestionInbox";
import PoolAssembly from "./pool/PoolAssembly";

const SUGGESTOR_FIELD = "suggestor"; // maps with empty slot = suggestion inbox

export default function AdminMappool() {
  const { session } = useOsuAuth();
  const suggestorName = session?.username || "";

  const [pools, setPools] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [maps, setMaps] = useState([]);
  const [loadingMaps, setLoadingMaps] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newPool, setNewPool] = useState({ name: "", tournament: "Tryouts 2026", pool_number: 1 });
  const [showNew, setShowNew] = useState(false);
  const [renaming, setRenaming] = useState(false);

  const loadPools = async () => {
    try {
      const res = await base44.entities.Mappool.list("-created_date", 50);
      setPools(res || []);
      if (!activeId && res && res.length) setActiveId(res[0].id);
    } catch {
      setPools([]);
    }
  };

  const loadMaps = async () => {
    if (!activeId) {
      setMaps([]);
      setLoadingMaps(false);
      return;
    }
    setLoadingMaps(true);
    try {
      const res = await base44.entities.PoolMap.filter({ mappool_id: activeId }, "order", 200);
      setMaps(res || []);
    } catch {
      setMaps([]);
    } finally {
      setLoadingMaps(false);
    }
  };

  useEffect(() => {
    loadPools();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadMaps();
    // realtime: refresh when any PoolMap changes (multi-admin collaboration)
    const unsub = base44.entities.PoolMap.subscribe(() => loadMaps());
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  const activePool = useMemo(() => pools?.find((p) => p.id === activeId) || null, [pools, activeId]);

  const suggestions = maps.filter((m) => !m.slot);
  const assembly = maps.filter((m) => !!m.slot);

  const createPool = async () => {
    if (!newPool.name) return;
    setCreating(true);
    try {
      const created = await base44.entities.Mappool.create({
        name: newPool.name,
        tournament: newPool.tournament || "Tryouts 2026",
        pool_number: Number(newPool.pool_number) || 1,
        status: "draft",
        order: 0,
      });
      setShowNew(false);
      setNewPool({ name: "", tournament: "Tryouts 2026", pool_number: 1 });
      await loadPools();
      setActiveId(created.id);
    } finally {
      setCreating(false);
    }
  };

  const toggleRelease = async () => {
    if (!activePool) return;
    const next = activePool.status === "released" ? "draft" : "released";
    await base44.entities.Mappool.update(activePool.id, {
      status: next,
      released_date: next === "released" ? new Date().toISOString() : activePool.released_date,
    });
    loadPools();
  };

  const saveMap = async (data) => {
    await base44.entities.PoolMap.create({ ...data, mappool_id: activeId });
    // loadMaps runs via subscription, but also refresh defensively
    loadMaps();
  };

  const assignSuggestion = async (m) => {
    const skillset = m.skillset || prompt("Skillset (ex: STAMINA):", "STAMINA");
    if (!skillset) return;
    const slot = prompt("Slot label (ex: STAMINA1):", `${skillset.replace(/\s/g, "")}1`);
    if (!slot) return;
    await base44.entities.PoolMap.update(m.id, {
      skillset,
      slot,
      weights: { [skillset]: 1 },
    });
    loadMaps();
  };

  const unassign = async (m) => {
    await base44.entities.PoolMap.update(m.id, { slot: "", weights: {} });
    loadMaps();
  };

  const removeMap = async (m) => {
    if (!window.confirm(`Remover "${m.title || m.beatmap_id}" do pool?`)) return;
    await base44.entities.PoolMap.delete(m.id);
    loadMaps();
  };

  if (pools === null) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Pool selector + actions */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/60 p-3">
        <div className="relative">
          <select
            value={activeId || ""}
            onChange={(e) => setActiveId(e.target.value)}
            className="appearance-none rounded-md border border-input bg-background py-2 pl-3 pr-9 text-sm font-medium"
          >
            {pools.length === 0 && <option value="">Nenhum pool</option>}
            {pools.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.status === "released" ? "✓" : "· draft"}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>

        {activePool && (
          <>
            <button
              onClick={toggleRelease}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold ${
                activePool.status === "released"
                  ? "bg-accent/15 text-accent"
                  : "bg-primary text-primary-foreground"
              }`}
            >
              {activePool.status === "released" ? (
                <>
                  <Check className="h-4 w-4" /> Liberado
                </>
              ) : (
                <>
                  <Rocket className="h-4 w-4" /> Liberar pool
                </>
              )}
            </button>
            <span className="text-xs text-muted-foreground">
              Pool {activePool.pool_number} · {activePool.tournament}
            </span>
          </>
        )}

        <button
          onClick={() => setShowNew((s) => !s)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-secondary"
        >
          <Plus className="h-4 w-4" /> Novo pool
        </button>
      </div>

      {showNew && (
        <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-dashed border-border bg-secondary/30 p-4">
          <div>
            <label className="text-[11px] text-muted-foreground">Nome</label>
            <input
              value={newPool.name}
              onChange={(e) => setNewPool((p) => ({ ...p, name: e.target.value }))}
              placeholder="Tryouts 2026 — Pool 1"
              className="mt-0.5 w-56 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">Torneio</label>
            <input
              value={newPool.tournament}
              onChange={(e) => setNewPool((p) => ({ ...p, tournament: e.target.value }))}
              className="mt-0.5 w-40 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">Pool #</label>
            <input
              type="number"
              min="1"
              value={newPool.pool_number}
              onChange={(e) => setNewPool((p) => ({ ...p, pool_number: e.target.value }))}
              className="mt-0.5 w-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <button
            onClick={createPool}
            disabled={creating || !newPool.name}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar
          </button>
        </div>
      )}

      {!activePool ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          Crie um pool para começar a montar.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <SuggestionInbox
            suggestions={suggestions}
            loading={loadingMaps}
            suggestorName={suggestorName}
            onSaveMap={saveMap}
            onAssign={assignSuggestion}
            onRemove={removeMap}
          />
          <PoolAssembly
            maps={assembly}
            loading={loadingMaps}
            suggestorName={suggestorName}
            onSaveMap={saveMap}
            onUnassign={unassign}
            onRemove={removeMap}
            onSetSlot={(m, slot) => base44.entities.PoolMap.update(m.id, { slot })}
          />
        </div>
      )}
    </div>
  );
}