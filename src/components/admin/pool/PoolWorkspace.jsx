import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, Loader2,
  Inbox, Settings, LayoutList, RefreshCw,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getPoolConfig, buildSlots, fetchBeatmap } from "@/lib/poolDefaults";
import { computeModdedAttrs, modToArray } from "@/lib/poolConstants";
import SuggestionsSheet from "./SuggestionsSheet";
import SuggestionsBeta from "./SuggestionsBeta";
import ConfigSheet from "./ConfigSheet";
import MasterPool from "./MasterPool";

const TABS = [
  { id: "suggestions", label: "Sugestões", icon: Inbox },
  { id: "config", label: "Config", icon: Settings },
  { id: "master", label: "Master Pool", icon: LayoutList },
];

export default function PoolWorkspace({ pool, api, session, onBack, onPoolChanged }) {
  const [tab, setTab] = useState("suggestions");
  const [betaView, setBetaView] = useState(false);
  const [maps, setMaps] = useState([]);
  const [loadingMaps, setLoadingMaps] = useState(true);
  const [adding, setAdding] = useState(false);
  const [loadingSlot, setLoadingSlot] = useState(null);
  const [loadingAssignId, setLoadingAssignId] = useState(null);
  const [loadingDanId, setLoadingDanId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [recalcId, setRecalcId] = useState(null);
  const [recalcing, setRecalcing] = useState(false);

  const config = useMemo(() => getPoolConfig(pool), [pool]);
  const suggestorName = session?.username || "";
  const suggestorId = String(session?.osu_user_id || session?.id || "");

  const loadMaps = async (silent = false) => {
    if (!silent) setLoadingMaps(true);
    try {
      const res = await base44.entities.PoolMap.filter({ mappool_id: pool.id }, "order", 500);
      setMaps(res || []);
    } catch {
      setMaps([]);
    } finally {
      if (!silent) setLoadingMaps(false);
    }
  };

  // Apply a single PoolMap change to local state without a full refetch — this
  // is what makes the workspace feel instant instead of reloading the whole
  // table (the old loadMaps() after every edit refetched up to 500 rows).
  const applyRow = (row) => { if (row) setMaps((prev) => prev.map((m) => (m.id === row.id ? { ...m, ...row } : m))); };
  const addRow = (row) => { if (row) setMaps((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row])); };
  const removeRowById = (id) => setMaps((prev) => prev.filter((m) => m.id !== id));

  // Every pool write is bounded: a stalled backend call would leave the UI
  // spinning forever even though the server may finish the work later (the
  // "mapa só aparece quando reabro o pool" desync). Losing the race surfaces an
  // error and frees the spinner; the reconcile (loadMaps(true) no catch) ou a
  // subscription trás o estado de volta.
  const API_TIMEOUT_MS = 30000;
  // O invoke devolve a resposta HTTP embrulhada — o payload real ({ ok, row })
  // vive em `.data`. Sem desembrulhar, `res.row` é sempre undefined e nenhuma
  // atualização otimista chega na tela (era isso que forçava sair e voltar).
  const unwrap = (r) => (r && typeof r === "object" && r.data !== undefined ? r.data : r);
  const apiTimed = (action, payload) => {
    const p = api(action, payload).then(unwrap);
    p.catch(() => {}); // evita unhandled rejection se a corrida já terminou
    return Promise.race([
      p,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("A operação demorou demais — tente novamente.")), API_TIMEOUT_MS)
      ),
    ]);
  };

  useEffect(() => {
    loadMaps();
    // Realtime: apply events locally (no refetch). Double-applies are harmless
    // — an optimistic update plus the matching subscription event land the
    // same row by id.
    const unsub = base44.entities.PoolMap.subscribe((event) => {
      setMaps((prev) => {
        if (!event || !event.type) return prev;
        if (event.type === "create") {
          if (!event.data || prev.some((m) => m.id === event.id)) return prev;
          return [...prev, event.data];
        }
        if (event.type === "update") {
          if (!event.data) return prev;
          return prev.map((m) => (m.id === event.id ? { ...m, ...event.data } : m));
        }
        if (event.type === "delete") {
          return prev.filter((m) => m.id !== event.id);
        }
        return prev;
      });
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool.id]);

  const suggestions = useMemo(() => maps.filter((m) => !m.slot), [maps]);
  // Sort by the persisted `order` field so a drag-and-drop reorder (which
  // updates each map's `order` optimistically) is reflected immediately —
  // without this the rows snap back to their pre-drag position.
  const assembly = useMemo(
    () => maps.filter((m) => !!m.slot).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [maps]
  );
  const slots = useMemo(() => buildSlots(config), [config]);
  const allFilled = pool.dan_mode ? assembly.length > 0 : (slots.length > 0 && assembly.length >= slots.length);

  const addSuggestion = async (beatmapId, mod) => {
    if (maps.some((m) => String(m.beatmap_id) === String(beatmapId))) {
      alert("Esse beatmap já está no pool.");
      return;
    }
    setAdding(true);
    try {
      const bm = await fetchBeatmap(beatmapId, mod, session?.access_token);
      const res = await apiTimed("createPoolMap", {
        data: {
          ...bm,
          mappool_id: pool.id,
          slot: "",
          skillset: "",
          secondary_skillset: "",
          mod,
          notes: "",
          suggestor_name: suggestorName,
          suggestor_id: suggestorId,
          weights: {},
        },
      });
      addRow(res?.row);
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao buscar beatmap.");
      loadMaps(true);
    } finally {
      setAdding(false);
    }
  };

  const addSuggestions = async (ids, mod) => {
    const unique = ids.filter((id) => !maps.some((m) => String(m.beatmap_id) === String(id)));
    if (!unique.length) {
      alert("Esses beatmaps já estão no pool.");
      return;
    }
    setAdding(true);
    const failed = [];
    for (const id of unique) {
      try {
        const bm = await fetchBeatmap(id, mod, session?.access_token);
        const res = await apiTimed("createPoolMap", {
          data: { ...bm, mappool_id: pool.id, slot: "", skillset: "", secondary_skillset: "", mod, notes: "", suggestor_name: suggestorName, suggestor_id: suggestorId, weights: {} },
        });
        addRow(res?.row);
      } catch (e) {
        failed.push(id);
      }
    }
    setAdding(false);
    if (failed.length) {
      alert(`Falha ao buscar: ${failed.join(", ")}`);
      loadMaps(true);
    }
  };

  // When a map's mod changes, re-fetch its mod-adjusted attributes from osu!
  // so the displayed SR / BPM / AR / OD actually match the new mod. This runs
  // for mod edits made anywhere (Sugestões tab or Master Pool assembly).
  // Import a pre-resolved list of beatmaps (from the osu!collector import).
  // Each item already carries osu! metadata, so we create PoolMap records
  // directly — no per-map osu! API call (avoids the shared-IP throttling that
  // the one-by-one bulk add hits). Maps land as suggestions with the chosen
  // mod; modded AR/CS/OD/BPM are computed client-side from the base attrs
  // (SR stays at base until a per-row mod edit re-fetches the official value).
  const importMany = async (items, mod = "NM") => {
    const unique = items.filter((it) => !maps.some((m) => String(m.beatmap_id) === String(it.beatmap_id)));
    if (!unique.length) {
      alert("Esses beatmaps já estão no pool.");
      return;
    }
    setAdding(true);
    const failed = [];
    const modArr = modToArray(mod);
    const needResolve = [];
    for (const it of unique) {
      try {
        const baseAttrs = {
          base_sr: it.base_sr, bpm: it.bpm, length: it.length,
          cs: it.cs, ar: it.ar, od: it.od, hp: it.hp, combo: it.combo,
          count_circles: it.count_circles, count_sliders: it.count_sliders, count_spinners: it.count_spinners,
        };
        // The collection search already converts to the chosen mod and returns
        // modded_sr + modded_attrs; reuse them. Items without modded_sr (manual
        // adds) fall back to the formula and get a real SR resolved in the bg.
        const modded = it.modded_attrs || computeModdedAttrs(baseAttrs, modArr, it.modded_sr ?? null);
        const modded_sr = it.modded_sr != null ? it.modded_sr : modded.sr;
        const res = await apiTimed("createPoolMap", {
          data: {
            beatmap_id: it.beatmap_id, title: it.title, artist: it.artist, version: it.version,
            base_sr: it.base_sr, modded_sr,
            cached_attrs: baseAttrs, modded_attrs: modded,
            cover: it.cover, disallowed: !!it.disallowed,
            mappool_id: pool.id, slot: "", skillset: "", secondary_skillset: "",
            mod, notes: "", suggestor_name: suggestorName, suggestor_id: suggestorId, weights: {},
          },
        });
        addRow(res?.row);
        if (modded_sr == null) needResolve.push(it.beatmap_id);
      } catch (e) {
        failed.push(it.beatmap_id);
      }
    }
    setAdding(false);
    // Resolve real modded SR only for maps that came in without it.
    if (needResolve.length) {
      api("resolveAttrs", { items: needResolve.map((id) => ({ beatmap_id: id, mod })), pool_id: pool.id }).catch(() => {});
    }
    if (failed.length) {
      alert(`Falha ao adicionar: ${failed.join(", ")}`);
      loadMaps(true);
    }
  };

  const updateMap = async (id, data) => {
    if (data.mod !== undefined) {
      const existing = maps.find((m) => m.id === id);
      if (existing && data.mod !== (existing.mod || "NM")) {
        setRecalcId(id);
        try {
          const bm = await fetchBeatmap(existing.beatmap_id, data.mod, session?.access_token);
          const res = await apiTimed("updatePoolMap", {
            id,
            data: {
              ...data,
              modded_sr: bm.modded_sr,
              modded_attrs: bm.modded_attrs,
              base_sr: bm.base_sr,
              cached_attrs: bm.cached_attrs,
            },
          });
          applyRow(res?.row);
          return;
        } catch (e) {
          alert(e?.response?.data?.error || "Falha ao recalcular atributos do mod.");
          loadMaps(true);
          return;
        } finally {
          setRecalcId(null);
        }
      }
    }
    const res = await apiTimed("updatePoolMap", { id, data });
    applyRow(res?.row);
  };

  const removeMap = async (m) => {
    if (!window.confirm(`Remover "${m.title || m.beatmap_id}"?`)) return;
    await apiTimed("deletePoolMap", { id: m.id });
    removeRowById(m.id);
  };

  // Bulk delete a set of suggestion maps without per-map confirmation — the
  // confirmation happens once, in the AlertDialog of the Sugestões toolbar.
  const bulkRemoveMaps = async (maps) => {
    if (!maps || !maps.length) return;
    const ids = maps.map((m) => m.id);
    try {
      await base44.entities.PoolMap.deleteMany({ id: { $in: ids } });
      setMaps((prev) => prev.filter((m) => !ids.includes(m.id)));
    } catch (e) {
      alert("Falha ao excluir em massa.");
    }
  };

  const onSlotLoad = async (beatmapId, slotLabel) => {
    const slot = slots.find((s) => s.label === slotLabel);
    if (!slot) return;
    setLoadingSlot(slotLabel);
    try {
      const existing = maps.find((m) => String(m.beatmap_id) === String(beatmapId));
      if (existing) {
        const data = { slot: slot.label };
        if (!existing.skillset) data.skillset = slot.skillset;
        const res = await apiTimed("updatePoolMap", { id: existing.id, data });
        applyRow(res?.row);
      } else {
        const bm = await fetchBeatmap(beatmapId, "NM", session?.access_token);
        const res = await apiTimed("createPoolMap", {
          data: {
            ...bm,
            mappool_id: pool.id,
            slot: slot.label,
            skillset: slot.skillset,
            secondary_skillset: "",
            mod: "NM",
            notes: "",
            suggestor_name: suggestorName,
            suggestor_id: suggestorId,
            weights: { [slot.skillset]: 1 },
          },
        });
        addRow(res?.row);
      }
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao carregar o beatmap.");
      loadMaps(true);
    } finally {
      setLoadingSlot(null);
    }
  };

  const onClearSlot = async (map) => {
    const res = await apiTimed("updatePoolMap", { id: map.id, data: { slot: "" } });
    applyRow(res?.row);
  };

  // DAN pools cover a single skillset, so maps are auto-appended in load order
  // — no slot husks to pick from. The slot is just an auto index (SKILLSET{n})
  // so the public DanMapList badge still has something to show; the ranking
  // math itself ignores `slot` entirely.
  const onDanAdd = async (beatmapId) => {
    const id = String(beatmapId || "").replace(/\D/g, "");
    if (!id) return;
    const skillset = pool.dan_skillset || (config.skillsets[0] && config.skillsets[0].id) || "";
    const used = assembly
      .filter((m) => (m.skillset || "") === skillset)
      .map((m) => parseInt(String(m.slot || "").replace(/\D/g, ""), 10))
      .filter((n) => Number.isFinite(n));
    const next = (used.length ? Math.max(...used) : 0) + 1;
    const slotLabel = skillset ? `${skillset}${next}` : String(next);
    setLoadingDanId(id);
    try {
      const existing = maps.find((m) => String(m.beatmap_id) === String(id));
      if (existing) {
        const data = { slot: slotLabel };
        if (!existing.skillset) data.skillset = skillset;
        const res = await apiTimed("updatePoolMap", { id: existing.id, data });
        applyRow(res?.row);
      } else {
        const bm = await fetchBeatmap(id, "NM", session?.access_token);
        const res = await apiTimed("createPoolMap", {
          data: {
            ...bm,
            mappool_id: pool.id,
            slot: slotLabel,
            skillset,
            secondary_skillset: "",
            mod: "NM",
            notes: "",
            suggestor_name: suggestorName,
            suggestor_id: suggestorId,
            weights: { [skillset]: 1 },
          },
        });
        addRow(res?.row);
      }
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao carregar o beatmap.");
      loadMaps(true);
    } finally {
      setLoadingDanId(null);
    }
  };

  const onAssign = async (suggestion, target) => {
    if (!target) return;
    setLoadingAssignId(suggestion.id);
    try {
      const data = { slot: target.label };
      if (!suggestion.skillset) data.skillset = target.skillset;
      const res = await apiTimed("updatePoolMap", { id: suggestion.id, data });
      applyRow(res?.row);
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao atribuir.");
      loadMaps(true);
    } finally {
      setLoadingAssignId(null);
    }
  };

  // Reorder maps in a Dan assembly (drag-and-drop). Persists the new order via
  // bulkUpdate and renumbers the cosmetic SKILLSET{n} slot labels to match.
  const onReorder = async (reordered) => {
    const skillset = pool.dan_skillset || (config.skillsets[0] && config.skillsets[0].id) || "";
    const updates = reordered.map((m, i) => ({
      id: m.id,
      order: i,
      slot: skillset ? `${skillset}${i + 1}` : String(i + 1),
    }));
    setBusy(true);
    try {
      await apiTimed("reorderPoolMaps", { updates });
      const updById = new Map(updates.map((u) => [u.id, u]));
      setMaps((prev) => prev.map((m) => {
        const u = updById.get(m.id);
        return u ? { ...m, order: u.order, slot: u.slot } : m;
      }));
    } catch (e) {
      alert("Falha ao reordenar.");
      loadMaps(true);
    } finally {
      setBusy(false);
    }
  };

  const toggleRelease = async () => {
    if (pool.status !== "released" && pool.website_tournament === false) return;
    const next = pool.status === "released" ? "draft" : "released";
    const data = { status: next, released_date: next === "released" ? new Date().toISOString() : pool.released_date };
    // Dan pools publish to the Dans page via a single release action — flip
    // visible alongside status so no separate "Visível publicamente" toggle
    // is needed.
    if (pool.dan_mode) data.visible = next === "released";
    await apiTimed("updatePool", { id: pool.id, data });
    onPoolChanged();
  };

  const toggleWebsite = async (val) => {
    await apiTimed("updatePool", { id: pool.id, data: { website_tournament: val } });
    onPoolChanged();
  };

  const toggleVisible = async () => {
    await apiTimed("updatePool", { id: pool.id, data: { visible: !(pool.visible === true) } });
    onPoolChanged();
  };

  const deletePool = async () => {
    if (!window.confirm(`Apagar o pool "${pool.name}" e todos os seus ${maps.length} mapa(s)? Isso não pode ser desfeito.`)) return;
    setBusy(true);
    try {
      await apiTimed("deletePool", { id: pool.id });
      onBack();
    } finally {
      setBusy(false);
    }
  };

  const saveConfig = async (cfg) => {
    await apiTimed("updatePool", { id: pool.id, data: { config: cfg } });
    onPoolChanged();
  };

  const recalcAll = async () => {
    const items = maps.filter((m) => m.beatmap_id).map((m) => ({ beatmap_id: String(m.beatmap_id), mod: m.mod || "NM" }));
    if (!items.length) return;
    if (!window.confirm(`Recalcular SR e atributos dos ${items.length} mapa(s) do pool?`)) return;
    setRecalcing(true);
    try {
      await api("resolveAttrs", { items, pool_id: pool.id });
      loadMaps();
    } catch (e) {
      alert("Falha ao recalcular.");
    } finally {
      setRecalcing(false);
    }
  };

  const released = pool.status === "released";

  return (
    <div className="space-y-6">
      {/* Nav + tabs */}
      <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card/60 p-1.5">
        <button onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-secondary">
          <ArrowLeft className="h-4 w-4" /> Admin
        </button>
        <div className="mx-1 h-6 w-px bg-border" />
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={
                "inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors " +
                (active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")
              }
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={recalcAll}
          disabled={recalcing || !maps.length}
          title="Recalcular SR e atributos de todos os mapas (com os mods atuais)"
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-secondary disabled:opacity-50"
        >
          {recalcing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Recalcular
        </button>
      </div>

      {loadingMaps ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <>
          {tab === "suggestions" && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBetaView(false)}
                  className={
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors " +
                    (!betaView ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:bg-secondary")
                  }
                >
                  Padrão
                </button>
                <button
                  type="button"
                  onClick={() => setBetaView(true)}
                  className={
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors " +
                    (betaView ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:bg-secondary")
                  }
                >
                  Beta
                  <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-500 dark:text-amber-300">beta</span>
                </button>
              </div>
              {!betaView ? (
                <SuggestionsSheet
                  pool={pool}
                  config={config}
                  suggestions={suggestions}
                  onAdd={addSuggestion}
                  onAddMany={addSuggestions}
                  onImportMany={importMany}
                  onUpdate={updateMap}
                  onRemove={removeMap}
                  onBulkRemove={bulkRemoveMaps}
                  adding={adding}
                  recalcId={recalcId}
                  session={session}
                />
              ) : (
                <SuggestionsBeta
                  pool={pool}
                  config={config}
                  suggestions={suggestions}
                  onAdd={addSuggestion}
                  onAddMany={addSuggestions}
                  onImportMany={importMany}
                  onUpdate={updateMap}
                  onRemove={removeMap}
                  onBulkRemove={bulkRemoveMaps}
                  adding={adding}
                  recalcId={recalcId}
                  session={session}
                />
              )}
            </div>
          )}
          {tab === "config" && (
            <ConfigSheet
              pool={pool}
              config={config}
              onSave={saveConfig}
              onToggleRelease={toggleRelease}
              onToggleWebsite={toggleWebsite}
              onToggleVisible={toggleVisible}
              canRelease={allFilled}
              filledSlots={assembly.length}
              slotCount={slots.length}
              onDelete={deletePool}
              busy={busy}
            />
          )}
          {tab === "master" && (
            <MasterPool
              suggestions={suggestions}
              assembly={assembly}
              slots={slots}
              config={config}
              danMode={!!pool.dan_mode}
              onAssign={onAssign}
              onSlotLoad={onSlotLoad}
              onClearSlot={onClearSlot}
              onUpdateMap={updateMap}
              onDanAdd={onDanAdd}
              onReorder={onReorder}
              loadingAssignId={loadingAssignId}
              loadingSlot={loadingSlot}
              loadingDanId={loadingDanId}
              recalcId={recalcId}
            />
          )}
        </>
      )}
    </div>
  );
}