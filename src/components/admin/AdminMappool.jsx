import { useEffect, useState, useMemo } from "react";
import { Loader2, Plus, Rocket, Check, Trash2, AlertTriangle, ChevronDown } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { Switch } from "@/components/ui/switch";
import PoolSelect from "@/components/PoolSelect";
import BeatmapPicker from "./pool/BeatmapPicker";
import PoolSpreadsheet from "./pool/PoolSpreadsheet";
import { computeModdedAttrs, modToArray } from "@/lib/poolConstants";

export default function AdminMappool({ api }) {
  const { session } = useOsuAuth();
  const suggestorName = session?.username || "";
  const suggestorId = String(session?.osu_user_id || session?.id || "");

  const [pools, setPools] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [maps, setMaps] = useState([]);
  const [loadingMaps, setLoadingMaps] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newPool, setNewPool] = useState({ name: "", tournament: "Tryouts 2026", pool_number: 1, website_tournament: true });
  const [showNew, setShowNew] = useState(false);
  const [changingModId, setChangingModId] = useState(null);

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
    const unsub = base44.entities.PoolMap.subscribe(() => loadMaps());
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  const activePool = useMemo(() => pools?.find((p) => p.id === activeId) || null, [pools, activeId]);

  const poolOptions = useMemo(
    () => (pools || []).map((p) => ({
      value: p.id,
      label: p.name,
      hint: `${p.tournament} · Pool ${p.pool_number} · ${p.status === "released" ? "liberado" : "rascunho"}${p.website_tournament === false ? " · não-site" : ""}`,
    })),
    [pools]
  );

  const createPool = async () => {
    if (!newPool.name) return;
    setCreating(true);
    try {
      const created = (await api("createPool", {
        data: {
          name: newPool.name,
          tournament: newPool.tournament || "Tryouts 2026",
          pool_number: Number(newPool.pool_number) || 1,
          status: "draft",
          website_tournament: newPool.website_tournament !== false,
          order: 0,
        },
      })).row;
      setShowNew(false);
      setNewPool({ name: "", tournament: "Tryouts 2026", pool_number: 1, website_tournament: true });
      await loadPools();
      setActiveId(created.id);
    } finally {
      setCreating(false);
    }
  };

  const toggleRelease = async () => {
    if (!activePool) return;
    if (activePool.status !== "released" && activePool.website_tournament === false) return;
    const next = activePool.status === "released" ? "draft" : "released";
    await api("updatePool", {
      id: activePool.id,
      data: {
        status: next,
        released_date: next === "released" ? new Date().toISOString() : activePool.released_date,
      },
    });
    loadPools();
  };

  const toggleWebsite = async (val) => {
    if (!activePool) return;
    await api("updatePool", { id: activePool.id, data: { website_tournament: val } });
    loadPools();
  };

  const deletePool = async () => {
    if (!activePool) return;
    const count = maps.length;
    const msg =
      `Apagar o pool "${activePool.name}"?\n\n` +
      `Isso remove o pool e TODOS os seus ${count} mapa(s) — sugestões e montagem.\n` +
      `Resultados já publicados NÃO são apagados, mas este pool não poderá mais ser publicado.\n\n` +
      `Esta ação não pode ser desfeita.`;
    if (!window.confirm(msg)) return;
    setDeleting(true);
    try {
      await api("deletePool", { id: activePool.id });
      await loadPools();
      setActiveId(null);
    } finally {
      setDeleting(false);
    }
  };

  const saveMap = async (data) => {
    await api("createPoolMap", { data: { ...data, mappool_id: activeId } });
    loadMaps();
  };

  const updateMap = async (id, data) => {
    await api("updatePoolMap", { id, data });
    loadMaps();
  };

  const removeMap = async (m) => {
    if (!window.confirm(`Remover "${m.title || m.beatmap_id}" do pool?`)) return;
    await api("deletePoolMap", { id: m.id });
    loadMaps();
  };

  const changeMod = async (m, newMod) => {
    if (newMod === (m.mod || "NM")) return;
    setChangingModId(m.id);
    try {
      const res = await base44.functions.invoke("osu_api", {
        action: "beatmap",
        beatmap_id: m.beatmap_id,
        mods: modToArray(newMod),
        access_token: session?.access_token,
      });
      const bm = res.data;
      const baseAttrs = bm.base_attrs || m.cached_attrs || {};
      const modded = computeModdedAttrs({ ...baseAttrs, base_sr: bm.base_sr }, modToArray(newMod), bm.modded_sr);
      await api("updatePoolMap", {
        id: m.id,
        data: {
          mod: newMod,
          base_sr: bm.base_sr,
          modded_sr: bm.modded_sr,
          cached_attrs: baseAttrs,
          modded_attrs: modded,
        },
      });
      loadMaps();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao recalcular atributos do mod.");
    } finally {
      setChangingModId(null);
    }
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
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card/60 p-3">
        <PoolSelect
          value={activeId || ""}
          onChange={setActiveId}
          options={poolOptions}
          placeholder={pools.length === 0 ? "Nenhum pool" : "Selecionar pool"}
          className="w-64"
        />
        {activePool && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span
              className={
                "rounded-full px-2 py-0.5 text-[11px] font-semibold " +
                (activePool.status === "released"
                  ? "bg-accent/15 text-accent"
                  : "bg-secondary text-secondary-foreground")
              }
            >
              {activePool.status === "released" ? "Liberado" : "Rascunho"}
            </span>
            <span>· Pool {activePool.pool_number}</span>
            <span>· {maps.length} mapas</span>
          </div>
        )}

        {activePool && (
          <div className="flex items-center gap-2">
            <Switch
              checked={activePool.website_tournament !== false}
              onCheckedChange={toggleWebsite}
              id="website-toggle"
            />
            <label htmlFor="website-toggle" className="text-xs font-medium text-muted-foreground cursor-pointer">
              Torneio do site
            </label>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          {activePool && (
            <>
              <button
                onClick={toggleRelease}
                disabled={activePool.website_tournament === false && activePool.status !== "released"}
                title={
                  activePool.website_tournament === false && activePool.status !== "released"
                    ? "Pools de torneios não-site não podem ser liberados publicamente."
                    : ""
                }
                className={
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 " +
                  (activePool.status === "released"
                    ? "bg-accent/15 text-accent"
                    : "bg-primary text-primary-foreground")
                }
              >
                {activePool.status === "released" ? (
                  <><Check className="h-4 w-4" /> Liberado</>
                ) : (
                  <><Rocket className="h-4 w-4" /> Liberar pool</>
                )}
              </button>
              <button
                onClick={deletePool}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
              >
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Apagar pool
              </button>
            </>
          )}
          <button
            onClick={() => setShowNew((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-secondary"
          >
            <Plus className="h-4 w-4" /> Novo pool
          </button>
        </div>
      </div>

      {activePool && activePool.website_tournament === false && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <span className="font-semibold">Pool de torneio não-site.</span> Ele não pode ser liberado nem publicado no site —
            os resultados ficam visíveis apenas aqui no admin (Cálculo & Resultados), sem afetar nada público.
          </div>
        </div>
      )}

      {showNew && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-dashed border-border bg-secondary/30 p-4">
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
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Switch
              checked={newPool.website_tournament}
              onCheckedChange={(v) => setNewPool((p) => ({ ...p, website_tournament: v }))}
            />
            Torneio do site
          </label>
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
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          Crie um pool para começar a montar.
        </div>
      ) : (
        <>
          <BeatmapPicker
            skillset={null}
            suggestorName={suggestorName}
            suggestorId={suggestorId}
            onSave={saveMap}
            defaultMod="NM"
            expanded
          />
          <PoolSpreadsheet
            maps={maps}
            loading={loadingMaps}
            onUpdate={updateMap}
            onRemove={removeMap}
            onChangeMod={changeMod}
            changingModId={changingModId}
          />
        </>
      )}
    </div>
  );
}