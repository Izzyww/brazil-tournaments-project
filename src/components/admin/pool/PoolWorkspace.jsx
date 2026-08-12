import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, Loader2, Check, Rocket, Trash2,
  Inbox, Settings, LayoutList,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Switch } from "@/components/ui/switch";
import { getPoolConfig, buildSlots, fetchBeatmap } from "@/lib/poolDefaults";
import SuggestionsSheet from "./SuggestionsSheet";
import ConfigSheet from "./ConfigSheet";
import MasterPool from "./MasterPool";

const TABS = [
  { id: "suggestions", label: "Sugestões", icon: Inbox },
  { id: "config", label: "Config", icon: Settings },
  { id: "master", label: "Master Pool", icon: LayoutList },
];

export default function PoolWorkspace({ pool, api, session, onBack, onPoolChanged }) {
  const [tab, setTab] = useState("suggestions");
  const [maps, setMaps] = useState([]);
  const [loadingMaps, setLoadingMaps] = useState(true);
  const [adding, setAdding] = useState(false);
  const [loadingSlot, setLoadingSlot] = useState(null);
  const [loadingAssignId, setLoadingAssignId] = useState(null);
  const [busy, setBusy] = useState(false);

  const config = useMemo(() => getPoolConfig(pool), [pool]);
  const suggestorName = session?.username || "";
  const suggestorId = String(session?.osu_user_id || session?.id || "");

  const loadMaps = async () => {
    setLoadingMaps(true);
    try {
      const res = await base44.entities.PoolMap.filter({ mappool_id: pool.id }, "order", 500);
      setMaps(res || []);
    } catch {
      setMaps([]);
    } finally {
      setLoadingMaps(false);
    }
  };

  useEffect(() => {
    loadMaps();
    const unsub = base44.entities.PoolMap.subscribe(() => loadMaps());
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool.id]);

  const suggestions = useMemo(() => maps.filter((m) => !m.slot), [maps]);
  const assembly = useMemo(() => maps.filter((m) => !!m.slot), [maps]);
  const slots = useMemo(() => buildSlots(config), [config]);

  const addSuggestion = async (beatmapId, mod) => {
    if (maps.some((m) => String(m.beatmap_id) === String(beatmapId))) {
      alert("Esse beatmap já está no pool.");
      return;
    }
    setAdding(true);
    try {
      const bm = await fetchBeatmap(beatmapId, mod, session?.access_token);
      await api("createPoolMap", {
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
      loadMaps();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao buscar beatmap.");
    } finally {
      setAdding(false);
    }
  };

  const updateMap = async (id, data) => {
    await api("updatePoolMap", { id, data });
    loadMaps();
  };

  const removeMap = async (m) => {
    if (!window.confirm(`Remover "${m.title || m.beatmap_id}"?`)) return;
    await api("deletePoolMap", { id: m.id });
    loadMaps();
  };

  const onSlotLoad = async (beatmapId, slotLabel) => {
    const slot = slots.find((s) => s.label === slotLabel);
    if (!slot) return;
    setLoadingSlot(slotLabel);
    try {
      const existing = maps.find((m) => String(m.beatmap_id) === String(beatmapId));
      if (existing) {
        await api("updatePoolMap", {
          id: existing.id,
          data: { slot: slot.label, skillset: slot.skillset, weights: { [slot.skillset]: 1 } },
        });
      } else {
        const bm = await fetchBeatmap(beatmapId, "NM", session?.access_token);
        await api("createPoolMap", {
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
      }
      loadMaps();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao carregar o beatmap.");
    } finally {
      setLoadingSlot(null);
    }
  };

  const onClearSlot = async (map) => {
    await api("updatePoolMap", { id: map.id, data: { slot: "" } });
    loadMaps();
  };

  const onAssign = async (suggestion, target) => {
    if (!target) return;
    setLoadingAssignId(suggestion.id);
    try {
      await api("updatePoolMap", {
        id: suggestion.id,
        data: { slot: target.label, skillset: target.skillset, weights: { [target.skillset]: 1 } },
      });
      loadMaps();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao atribuir.");
    } finally {
      setLoadingAssignId(null);
    }
  };

  const toggleRelease = async () => {
    if (pool.status !== "released" && pool.website_tournament === false) return;
    const next = pool.status === "released" ? "draft" : "released";
    await api("updatePool", {
      id: pool.id,
      data: { status: next, released_date: next === "released" ? new Date().toISOString() : pool.released_date },
    });
    onPoolChanged();
  };

  const toggleWebsite = async (val) => {
    await api("updatePool", { id: pool.id, data: { website_tournament: val } });
    onPoolChanged();
  };

  const deletePool = async () => {
    if (!window.confirm(`Apagar o pool "${pool.name}" e todos os seus ${maps.length} mapa(s)? Isso não pode ser desfeito.`)) return;
    setBusy(true);
    try {
      await api("deletePool", { id: pool.id });
      onBack();
    } finally {
      setBusy(false);
    }
  };

  const saveConfig = async (cfg) => {
    await api("updatePool", { id: pool.id, data: { config: cfg } });
    onPoolChanged();
  };

  const released = pool.status === "released";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-sm font-medium hover:bg-secondary">
          <ArrowLeft className="h-4 w-4" /> Pools
        </button>
        <h2 className="font-heading text-xl font-extrabold tracking-tight">{pool.name}</h2>
        <span className={"rounded-full px-2 py-0.5 text-[11px] font-semibold " + (released ? "bg-accent/15 text-accent" : "bg-secondary text-secondary-foreground")}>
          {released ? "Liberado" : "Rascunho"}
        </span>
        <span className="text-xs text-muted-foreground">{maps.length} mapas · {suggestions.length} sugestões · {assembly.length} no assembly</span>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Switch checked={pool.website_tournament !== false} onCheckedChange={toggleWebsite} id="ws" />
            <label htmlFor="ws" className="text-xs text-muted-foreground">Torneio do site</label>
          </div>
          <button
            onClick={toggleRelease}
            disabled={pool.website_tournament === false && !released}
            title={pool.website_tournament === false && !released ? "Pools não-site não podem ser liberados" : ""}
            className={"inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50 " + (released ? "bg-accent/15 text-accent" : "bg-primary text-primary-foreground")}
          >
            {released ? <Check className="h-4 w-4" /> : <Rocket className="h-4 w-4" />} {released ? "Liberado" : "Liberar"}
          </button>
          <button onClick={deletePool} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Apagar
          </button>
        </div>
      </div>

      {pool.website_tournament === false && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-2.5 text-[11px] text-amber-600 dark:text-amber-400">
          Pool de torneio não-site — não pode ser liberado nem publicado publicamente.
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card/60 p-1.5">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors " +
                (active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")
              }
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {loadingMaps ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <>
          {tab === "suggestions" && (
            <SuggestionsSheet
              pool={pool}
              config={config}
              suggestions={suggestions}
              onAdd={addSuggestion}
              onUpdate={updateMap}
              onRemove={removeMap}
              adding={adding}
            />
          )}
          {tab === "config" && <ConfigSheet pool={pool} config={config} onSave={saveConfig} />}
          {tab === "master" && (
            <MasterPool
              suggestions={suggestions}
              assembly={assembly}
              slots={slots}
              config={config}
              onAssign={onAssign}
              onSlotLoad={onSlotLoad}
              onClearSlot={onClearSlot}
              loadingAssignId={loadingAssignId}
              loadingSlot={loadingSlot}
            />
          )}
        </>
      )}
    </div>
  );
}