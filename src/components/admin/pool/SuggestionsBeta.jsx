import { useMemo, useState } from "react";
import { Loader2, Plus, Trash2, Download, X, Star } from "lucide-react";
import { Image } from "@/components/ui/image";
import { MODS, resolveModdedAttrs, fmtSr, fmtBpm, fmtLength } from "@/lib/poolConstants";
import PlayableBanner from "@/components/pool/PlayableBanner";
import CollectionImport from "@/components/admin/pool/CollectionImport";
import SkillsetCell from "@/components/admin/pool/SkillsetCell";
import ValuesCell from "@/components/admin/pool/ValuesCell";
import { isOutOfSrRange, getSrRange } from "@/lib/poolDefaults";

const setIdOf = (m) => {
  const c = m.cover?.card || m.cover?.cover || m.cover?.list || "";
  return c.match(/beatmaps\/(\d+)\//)?.[1] || `b${m.beatmap_id}`;
};

function Badge({ tone, children }) {
  const tones = {
    bpm: "bg-accent text-accent-foreground",
    sr: "bg-primary text-primary-foreground",
  };
  return (
    <span className={"inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold " + (tones[tone] || "bg-muted text-foreground")}>
      {children}
    </span>
  );
}

function DiffRow({ m, pool, config, onUpdate, onRemove, recalcId }) {
  const { modded, base } = resolveModdedAttrs(m);
  const out = isOutOfSrRange(m, config);
  return (
    <div className="py-2.5 first:pt-0">
      <div className="flex items-center gap-2">
        <Badge tone="bpm">{fmtBpm(modded?.bpm ?? base.bpm)} bpm</Badge>
        <Badge tone="sr"><Star className="h-2.5 w-2.5 fill-current" /> {fmtSr(m.modded_sr ?? m.base_sr)}</Badge>
        <span className="min-w-0 flex-1 truncate text-xs font-medium" title={m.version}>[{m.version}]</span>
        <a
          href={`osu://b/${m.beatmap_id}`}
          title="osu!direct — abrir a dificuldade no osu!"
          className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-[10px] font-medium hover:bg-secondary"
        >
          osu!
        </a>
        <button onClick={() => onRemove(m)} title="Remover" className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        {recalcId === m.id ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
        ) : (
          <select
            value={m.mod || "NM"}
            onChange={(e) => onUpdate(m.id, { mod: e.target.value })}
            title="Mudar o mod recalcula o SR"
            className="w-16 rounded border border-input bg-background px-1.5 py-1 text-xs"
          >
            {MODS.map((mo) => <option key={mo} value={mo}>{mo}</option>)}
          </select>
        )}
        <SkillsetCell map={m} onUpdate={onUpdate} />
        {!pool.dan_mode && <ValuesCell map={m} config={config} onSave={(w) => onUpdate(m.id, { weights: w })} />}
        {(m.disallowed || out) && (
          <span className="rounded bg-destructive/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-destructive">
            {m.disallowed ? "disallowed" : "outside sr"}
          </span>
        )}
      </div>
    </div>
  );
}

// Beta Suggestions view — same features as SuggestionsSheet, but rendered as a
// two-column beatmapset card grid (header with blurred cover + diff rows with
// BPM/SR badges) to test a more visual, less table-heavy layout.
export default function SuggestionsBeta({ pool, config, suggestions, onAdd, onAddMany, onImportMany, onUpdate, onRemove, adding, recalcId, session }) {
  const [beatmapId, setBeatmapId] = useState("");
  const [mod, setMod] = useState("NM");
  const [showImport, setShowImport] = useState(false);
  const srRange = getSrRange(config);

  const sorted = srRange
    ? [...suggestions].sort((a, b) => (isOutOfSrRange(a, config) ? 1 : 0) - (isOutOfSrRange(b, config) ? 1 : 0))
    : suggestions;

  const groups = useMemo(() => {
    const map = new Map();
    for (const m of sorted) {
      const sid = setIdOf(m);
      if (!map.has(sid)) map.set(sid, []);
      map.get(sid).push(m);
    }
    return [...map.values()];
  }, [sorted]);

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
        <button onClick={() => setShowImport((s) => !s)} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary">
          {showImport ? <X className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
          {showImport ? "Fechar importação" : "Importar de coleção"}
        </button>
      </div>

      {showImport && <CollectionImport session={session} onImportMany={onImportMany} adding={adding} srRange={srRange} />}

      <div className="rounded-xl border border-border bg-card/40 p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="text-[11px] text-muted-foreground">Beatmap IDs <span className="text-muted-foreground/70">— cole vários, um por linha ou separados por vírgula</span></label>
            <textarea
              value={beatmapId} onChange={(e) => setBeatmapId(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
              placeholder="4864424, 3366726, 4864428" rows={2}
              className="mt-1 w-full resize-none rounded-md border border-input bg-background px-2.5 py-1.5 font-mono text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <div className="flex items-end gap-2">
            <div>
              <label className="text-[11px] text-muted-foreground">Mod</label>
              <select value={mod} onChange={(e) => setMod(e.target.value)} className="mt-1 w-24 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm">
                {MODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <button onClick={submit} disabled={adding || !beatmapId} className="inline-flex h-[34px] items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Adicionar
            </button>
          </div>
        </div>
        <div className="mt-2 text-xs text-muted-foreground">
          {suggestions.length} sugestões{srRange ? ` · ${sorted.filter((m) => isOutOfSrRange(m, config)).length} fora da faixa` : ""}
        </div>
      </div>

      {suggestions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center text-sm text-muted-foreground">
          Nenhuma sugestão. Cole um beatmap ID acima para começar.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {groups.map((diffs) => {
            const first = diffs[0];
            const cover = first.cover?.cover || first.cover?.card || first.cover?.list;
            const { modded, base } = resolveModdedAttrs(first);
            const duration = modded?.length != null ? fmtLength(modded.length) : base.length != null ? fmtLength(base.length) : "";
            return (
              <div key={setIdOf(first)} className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
                <div className="relative h-28 overflow-hidden">
                  {cover && <Image src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" fittingType="fill" />}
                  <div className={"absolute inset-0 " + (cover ? "bg-gradient-to-t from-black/75 via-black/20 to-black/5" : "")} />
                  <div className="absolute right-2 top-2">
                    <PlayableBanner map={first} className="h-9 w-9" variant="play" />
                  </div>
                  <div className="relative flex h-full items-end p-3 pr-14">
                    <div className="min-w-0">
                      <div className={"truncate font-heading text-sm font-bold " + (cover ? "text-white" : "text-foreground")} title={first.title}>{first.title}</div>
                      <div className={"flex items-center gap-1.5 text-[11px] " + (cover ? "text-white/80" : "text-muted-foreground")}>
                        <span className="truncate">{first.artist}</span>
                        {duration && <><span>·</span><span className="font-mono">{duration}</span></>}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="divide-y divide-border/50 p-3 pt-3">
                  {diffs.map((m) => (
                    <DiffRow key={m.id} m={m} pool={pool} config={config} onUpdate={onUpdate} onRemove={onRemove} recalcId={recalcId} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}