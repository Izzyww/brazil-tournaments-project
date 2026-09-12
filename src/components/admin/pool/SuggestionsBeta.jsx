import { useMemo, useState } from "react";
import { Loader2, Plus, Trash2, Download, X, Star, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { Image } from "@/components/ui/image";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogFooter,
  AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { MODS, resolveModdedAttrs, fmtSr, fmtBpm, fmtLength } from "@/lib/poolConstants";
import useSuggestionSort, { SORT_KEYS } from "@/components/admin/pool/useSuggestionSort";
import PlayableBanner from "@/components/pool/PlayableBanner";
import CollectionImport from "@/components/admin/pool/CollectionImport";
import SkillsetCell from "@/components/admin/pool/SkillsetCell";
import ValuesCell from "@/components/admin/pool/ValuesCell";
import ModPicker from "@/components/admin/pool/ModPicker";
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
    <div className="rounded-md bg-muted/50 p-2 dark:bg-background">
      <div className="flex items-center gap-2">
        <Badge tone="bpm">{fmtBpm(modded?.bpm ?? base.bpm)} bpm</Badge>
        <Badge tone="sr"><Star className="h-2.5 w-2.5 fill-current" /> {fmtSr(m.modded_sr ?? m.base_sr)}</Badge>
        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground" title={m.version}>[{m.version}]</span>
        {m.slot && (
          <span className="shrink-0 rounded bg-accent/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-accent-foreground dark:text-accent" title="Já está no master pool">
            {m.slot}
          </span>
        )}
        <button onClick={() => onRemove(m)} title="Remover" className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {recalcId === m.id ? (
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        ) : (
          <ModPicker mod={m.mod || "NM"} onChange={(mo) => onUpdate(m.id, { mod: mo })} />
        )}
        <SkillsetCell map={m} onUpdate={onUpdate} />
        {!pool.dan_mode && <ValuesCell map={m} config={config} onSave={(w) => onUpdate(m.id, { weights: w })} />}
        <a
          href={`osu://b/${m.beatmap_id}`}
          title="osu!direct — abrir a dificuldade no osu!"
          className="inline-flex h-7 min-w-[5.5rem] items-center justify-center gap-1 rounded-md border border-border px-3 text-[10px] font-medium hover:bg-secondary"
        >
          osu!direct
        </a>
        {(m.disallowed || out) && (
          <span className="inline-flex h-7 items-center rounded bg-destructive/15 px-1.5 text-[9px] font-semibold uppercase tracking-wide text-destructive">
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
export default function SuggestionsBeta({ pool, config, suggestions, onAdd, onAddMany, onImportMany, onUpdate, onRemove, onBulkRemove, adding, recalcId, session }) {
  const [beatmapId, setBeatmapId] = useState("");
  const [mod, setMod] = useState("NM");
  const [showImport, setShowImport] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const srRange = getSrRange(config);
  const { sorted, sortKey, sortDir, toggleSort } = useSuggestionSort(suggestions);

  const unfit = sorted.filter((m) => isOutOfSrRange(m, config) || m.disallowed);
  const runUnfit = () => { onBulkRemove?.(unfit); setConfirm(null); };
  const runAll = () => { onBulkRemove?.(sorted); setConfirm(null); };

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
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setShowImport((s) => !s)} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary">
          {showImport ? <X className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
          {showImport ? "Fechar importação" : "Importar de coleção"}
        </button>
        <button onClick={() => setConfirm("unfit")} disabled={!unfit.length} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary disabled:opacity-50">
          <AlertTriangle className="h-3.5 w-3.5" /> Excluir inadequados ({unfit.length})
        </button>
        <button onClick={() => setConfirm("all")} disabled={!sorted.length} className="inline-flex items-center gap-1.5 rounded-md border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50">
          <Trash2 className="h-3.5 w-3.5" /> Excluir todos ({sorted.length})
        </button>
      </div>

      {showImport && <CollectionImport session={session} onImportMany={onImportMany} adding={adding} srRange={srRange} />}

      {/* Ordenação — a visão Beta não tem cabeçalho de tabela, então os campos
          viram chips clicáveis (mesma lógica da visão Padrão). */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Ordenar</span>
        {SORT_KEYS.map((k) => {
          const active = sortKey === k.id;
          return (
            <button
              key={k.id}
              type="button"
              onClick={() => toggleSort(k.id)}
              className={
                "inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors " +
                (active ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:bg-secondary")
              }
            >
              {k.label}
              {active && (sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />)}
            </button>
          );
        })}
      </div>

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
          {suggestions.length} mapas · {suggestions.filter((m) => m.slot).length} no master pool{srRange ? ` · ${sorted.filter((m) => isOutOfSrRange(m, config)).length} fora da faixa` : ""}
        </div>
      </div>

      {suggestions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center text-sm text-muted-foreground">
          Nenhuma sugestão. Cole um beatmap ID acima para começar.
        </div>
      ) : (
        <div className="mx-auto grid grid-cols-1 gap-3 lg:grid-cols-2 max-w-[1120px]">
          {groups.map((diffs) => {
            const first = diffs[0];
            const cover = first.cover?.cover || first.cover?.card || first.cover?.list;
            const { modded, base } = resolveModdedAttrs(first);
            const duration = modded?.length != null ? fmtLength(modded.length) : base.length != null ? fmtLength(base.length) : "";
            return (
              <div key={setIdOf(first)} className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
                <div className="relative h-20 overflow-hidden">
                  {cover && <Image src={cover} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover" fittingType="fill" />}
                  <div className={"pointer-events-none absolute inset-0 " + (cover ? "bg-gradient-to-t from-black/75 via-black/20 to-black/5" : "")} />
                  <div className="absolute right-2 top-2 z-20 flex flex-col items-end gap-1">
                    <PlayableBanner map={first} className="h-8 w-8" variant="play" />
                    {duration && <span className="rounded bg-black/45 px-1 py-0.5 font-mono text-[9px] leading-none text-white">{duration}</span>}
                  </div>
                  <div className="relative z-10 flex h-full items-end p-2.5 pr-12">
                    <div className="min-w-0">
                      <div className={"truncate font-heading text-xs font-bold " + (cover ? "text-white" : "text-foreground")} title={first.title}>{first.title}</div>
                      <div className={"truncate text-[10px] " + (cover ? "text-white/80" : "text-muted-foreground")} title={first.artist}>{first.artist}</div>
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5 p-2.5">
                  {diffs.map((m) => (
                    <DiffRow key={m.id} m={m} pool={pool} config={config} onUpdate={onUpdate} onRemove={onRemove} recalcId={recalcId} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AlertDialog open={confirm === "unfit"} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir mapas inadequados?</AlertDialogTitle>
            <AlertDialogDescription>
              {unfit.length} mapa(s) fora da faixa de SR ou com artista não autorizado serão removidos. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={runUnfit} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir {unfit.length}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirm === "all"} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir todos os mapas?</AlertDialogTitle>
            <AlertDialogDescription>
              Todos os {sorted.length} mapa(s) sugeridos serão removidos. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={runAll} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir todos
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}