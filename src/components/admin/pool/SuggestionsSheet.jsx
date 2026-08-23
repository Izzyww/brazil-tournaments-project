import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, SlidersHorizontal, Download, X } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { MODS, resolveModdedAttrs, fmtSr, fmtAttr1, fmtBpm, fmtLength, SKILLSET_TAGS } from "@/lib/poolConstants";
import PlayableBanner from "@/components/pool/PlayableBanner";
import CollectionImport from "@/components/admin/pool/CollectionImport";
import { isOutOfSrRange, getSrRange } from "@/lib/poolDefaults";

// A per-skillset weight editor for one map. Opens a portaled popover (not
// clipped by the table's overflow) with a numeric input per config skillset.
// The saved `weights` object ({ SKILLSET: multiplier }) feeds the ranking math.
function ValuesCell({ map, config, onSave }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({});

  useEffect(() => {
    if (open) setDraft(map.weights || {});
  }, [open, map.weights]);

  const set = (id, v) =>
    setDraft((d) => ({ ...d, [id]: v === "" ? "" : Math.max(0, Number(v)) }));

  const activeCount = Object.values(map.weights || {}).filter((w) => Number(w) > 0).length;
  const chips = Object.entries(map.weights || {})
    .filter(([, w]) => Number(w) > 0)
    .slice(0, 3)
    .map(([k, w]) => `${k} ${w}×`);

  const save = () => {
    const cleaned = {};
    for (const [k, v] of Object.entries(draft)) if (Number(v) > 0) cleaned[k] = Number(v);
    onSave(cleaned);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Definir valores por skillset"
          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-secondary"
        >
          <SlidersHorizontal className="h-3 w-3" />
          {activeCount > 0 ? <span className="font-semibold text-primary">{activeCount}×</span> : <span className="text-muted-foreground">—</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Skillset values (pesos p/ o cálculo)
        </div>
        {chips.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1">
            {Object.entries(map.weights || {}).filter(([, w]) => Number(w) > 0).map(([k, w]) => (
              <span key={k} className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">{k} {w}×</span>
            ))}
          </div>
        )}
        <div className="max-h-60 space-y-1.5 overflow-y-auto">
          {config.skillsets.length === 0 && (
            <div className="text-xs text-muted-foreground">Nenhum skillset definido no Config.</div>
          )}
          {config.skillsets.map((s) => (
            <div key={s.id} className="flex items-center gap-2">
              <span className="w-28 truncate text-xs" title={s.name}>{s.name}</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={draft[s.id] ?? ""}
                onChange={(e) => set(s.id, e.target.value)}
                placeholder="0"
                className="w-20 rounded border border-input bg-background px-2 py-1 text-xs tabular-nums"
              />
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-end gap-1.5">
          <button onClick={() => setOpen(false)} className="rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-secondary">Cancelar</button>
          <button onClick={save} className="rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">Salvar</button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// The Suggestions tab: add maps by id, tag a mod, and set per-skillset weight
// values via the Values popover. Stats are read-only from fetched attributes.
export default function SuggestionsSheet({ pool, config, suggestions, onAdd, onAddMany, onImportMany, onUpdate, onRemove, adding, recalcId, session }) {
  const [beatmapId, setBeatmapId] = useState("");
  const [mod, setMod] = useState("NM");
  const [showImport, setShowImport] = useState(false);

  const srRange = getSrRange(config);
  const sorted = srRange
    ? [...suggestions].sort((a, b) => (isOutOfSrRange(a, config) ? 1 : 0) - (isOutOfSrRange(b, config) ? 1 : 0))
    : suggestions;

  const submit = () => {
    const ids = [...new Set(beatmapId.split(/[\s,;]+/).map((s) => s.replace(/\D/g, "")).filter(Boolean))];
    if (!ids.length) return;
    if (ids.length === 1) onAdd(ids[0], mod);
    else onAddMany(ids, mod);
    setBeatmapId("");
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setShowImport((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary"
        >
          {showImport ? <X className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
          {showImport ? "Fechar importação" : "Importar de coleção"}
        </button>
      </div>

      {showImport && (
        <CollectionImport session={session} onImportMany={onImportMany} adding={adding} />
      )}

      <div className="rounded-xl border border-border bg-card/40 p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="text-[11px] text-muted-foreground">Beatmap IDs <span className="text-muted-foreground/70">— cole vários, um por linha ou separados por vírgula</span></label>
            <textarea
              value={beatmapId}
              onChange={(e) => setBeatmapId(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
              placeholder="4864424, 3366726, 4864428"
              rows={2}
              className="mt-1 w-full resize-none rounded-md border border-input bg-background px-2.5 py-1.5 font-mono text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <div className="flex items-end gap-2">
            <div>
              <label className="text-[11px] text-muted-foreground">Mod</label>
              <select
                value={mod}
                onChange={(e) => setMod(e.target.value)}
                className="mt-1 w-24 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
              >
                {MODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <button
              onClick={submit}
              disabled={adding || !beatmapId}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Adicionar
            </button>
          </div>
        </div>
        <div className="mt-2 text-xs text-muted-foreground">
          {suggestions.length} sugestões{srRange ? ` · ${sorted.filter((m) => isOutOfSrRange(m, config)).length} fora da faixa` : ""}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-background">
        <table className="w-full border-collapse text-xs">
          <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-2 py-1.5">Cover</th>
              <th className="px-2 py-1.5">Map ID</th>
              <th className="min-w-[200px] px-2 py-1.5">Beatmap</th>
              <th className="px-2 py-1.5">Skillset</th>
              <th className="px-2 py-1.5">Secondary</th>
              <th className="px-2 py-1.5">Mod</th>
              {!pool.dan_mode && <th className="px-2 py-1.5">Values</th>}
              <th className="px-2 py-1.5 text-right">SR</th>
              <th className="px-2 py-1.5 text-right">BPM</th>
              <th className="px-2 py-1.5 text-right">Len</th>
              <th className="px-2 py-1.5 text-right">Combo</th>
              <th className="px-2 py-1.5 text-right">CS</th>
              <th className="px-2 py-1.5 text-right">AR</th>
              <th className="px-2 py-1.5 text-right">OD</th>
              <th className="px-2 py-1.5 text-center"></th>
            </tr>
          </thead>
          <tbody>
            {suggestions.length === 0 && (
              <tr>
                <td colSpan={pool.dan_mode ? 14 : 15} className="px-4 py-10 text-center text-muted-foreground">
                  Nenhuma sugestão. Cole um beatmap ID acima para começar.
                </td>
              </tr>
            )}
            {sorted.map((m) => {
              const { modded, base } = resolveModdedAttrs(m);
              const out = srRange && isOutOfSrRange(m, config);
              return (
                <tr key={m.id} className={"border-t border-border/50 hover:bg-secondary/20 " + (m.disallowed ? "bg-destructive/5 " : "") + (out ? "bg-amber-500/5" : "")}>
                  <td className="px-2 py-1.5">
                    <PlayableBanner map={m} className="h-10 w-16 rounded" />
                  </td>
                  <td className="px-2 py-1.5">
                    <a href={`https://osu.ppy.sh/beatmaps/${m.beatmap_id}`} target="_blank" rel="noreferrer" className="font-mono text-primary hover:underline">
                      {m.beatmap_id}
                    </a>
                  </td>
                  <td className="px-2 py-1.5">
                    <div className="max-w-[240px] truncate font-medium" title={`${m.artist} - ${m.title}`}>{m.artist} — {m.title}</div>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <span className="truncate" title={m.version}>[{m.version}]</span>
                      {(m.disallowed || out) && (
                        <span className="inline-flex items-center rounded bg-destructive/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-destructive">
                          {m.disallowed ? "disallowed artist" : "outside sr range"}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={m.skillset || ""}
                      onChange={(e) => onUpdate(m.id, { skillset: e.target.value })}
                      className="w-32 rounded border border-input bg-background px-1.5 py-1 text-xs"
                    >
                      <option value="">—</option>
                      {SKILLSET_TAGS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={m.secondary_skillset || ""}
                      onChange={(e) => onUpdate(m.id, { secondary_skillset: e.target.value })}
                      className="w-32 rounded border border-input bg-background px-1.5 py-1 text-xs"
                    >
                      <option value="">—</option>
                      {SKILLSET_TAGS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    {recalcId === m.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    ) : (
                      <select
                        value={m.mod || "NM"}
                        onChange={(e) => onUpdate(m.id, { mod: e.target.value })}
                        title="Mudar o mod recalcula o SR"
                        className="w-16 rounded border border-input bg-background px-1.5 py-1 text-xs"
                      >
                        {MODS.map((mo) => (
                          <option key={mo} value={mo}>{mo}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  {!pool.dan_mode && (
                    <td className="px-2 py-1.5">
                      <ValuesCell map={m} config={config} onSave={(w) => onUpdate(m.id, { weights: w })} />
                    </td>
                  )}
                  <td className={"px-2 py-1.5 text-right font-mono " + (out ? "font-semibold text-amber-600 dark:text-amber-400" : "text-foreground")}>
                    {fmtSr(m.modded_sr ?? m.base_sr)}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtBpm(modded?.bpm ?? base.bpm)}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{modded?.length != null ? fmtLength(modded.length) : base.length != null ? fmtLength(base.length) : "–"}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-muted-foreground">{base.combo ?? "–"}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtAttr1(modded?.cs ?? base.cs)}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtAttr1(modded?.ar ?? base.ar)}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtAttr1(modded?.od ?? base.od)}</td>
                  <td className="px-2 py-1.5 text-center">
                    <button onClick={() => onRemove(m)} className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="Remover sugestão">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}