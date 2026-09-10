import { useMemo, useState } from "react";
import { Loader2, Plus, Trash2, Download, X, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { MODS, resolveModdedAttrs, fmtSr, fmtAttr1, fmtBpm, fmtLength } from "@/lib/poolConstants";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogFooter,
  AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import PlayableBanner from "@/components/pool/PlayableBanner";
import CollectionImport from "@/components/admin/pool/CollectionImport";
import SkillsetCell from "@/components/admin/pool/SkillsetCell";
import ValuesCell from "@/components/admin/pool/ValuesCell";
import { isOutOfSrRange, getSrRange } from "@/lib/poolDefaults";


// The Suggestions tab: add maps by id, tag a mod, and set per-skillset weight
// values via the Values popover. Stats are read-only from fetched attributes.
export default function SuggestionsSheet({ pool, config, suggestions, onAdd, onAddMany, onImportMany, onUpdate, onRemove, onBulkRemove, adding, recalcId, session }) {
  const [beatmapId, setBeatmapId] = useState("");
  const [mod, setMod] = useState("NM");
  const [showImport, setShowImport] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("desc");

  const srRange = getSrRange(config);

  // Ordenação clicável: sem coluna ativa, mantém a ordem original (mais
  // recentes primeiro). Os valores ordenados são os mesmos exibidos na linha
  // (com o mod aplicado), com nulls por último nas duas direções.
  const sorted = useMemo(() => {
    const rows = [...suggestions];
    if (!sortKey) {
      rows.sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0));
      return rows;
    }
    const valueOf = (m) => {
      if (sortKey === "beatmap_id") return Number(m.beatmap_id) || null;
      if (sortKey === "sr") return m.modded_sr ?? m.base_sr;
      const { modded, base } = resolveModdedAttrs(m);
      if (sortKey === "bpm") return modded?.bpm ?? base.bpm;
      if (sortKey === "len") return modded?.length ?? base.length;
      if (sortKey === "cs") return modded?.cs ?? base.cs;
      if (sortKey === "ar") return modded?.ar ?? base.ar;
      if (sortKey === "od") return modded?.od ?? base.od;
      return null;
    };
    rows.sort((a, b) => {
      const av = valueOf(a);
      const bv = valueOf(b);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      return sortDir === "asc" ? av - bv : bv - av;
    });
    return rows;
  }, [suggestions, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  };

  const sortIcon = (key) =>
    sortKey === key ? (sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : null;

  const unfit = sorted.filter((m) => isOutOfSrRange(m, config) || m.disallowed);
  const runUnfit = () => { onBulkRemove?.(unfit); setConfirm(null); };
  const runAll = () => { onBulkRemove?.(sorted); setConfirm(null); };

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
        <button
          onClick={() => setShowImport((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary"
        >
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

      {showImport && (
        <CollectionImport session={session} onImportMany={onImportMany} adding={adding} srRange={srRange} />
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
              <th className="px-2 py-1.5">
                <button type="button" onClick={() => toggleSort("beatmap_id")} className="inline-flex items-center gap-0.5 hover:text-foreground">Map ID {sortIcon("beatmap_id")}</button>
              </th>
              <th className="px-2 py-1.5 text-center">osu!</th>
              <th className="min-w-[200px] px-2 py-1.5">Beatmap</th>
              <th className="px-2 py-1.5">Skillset</th>
              <th className="px-2 py-1.5">Mod</th>
              {!pool.dan_mode && <th className="px-2 py-1.5">Values</th>}
              <th className="px-2 py-1.5 text-right">
                <button type="button" onClick={() => toggleSort("sr")} className="inline-flex items-center gap-0.5 hover:text-foreground">SR {sortIcon("sr")}</button>
              </th>
              <th className="px-2 py-1.5 text-right">
                <button type="button" onClick={() => toggleSort("bpm")} className="inline-flex items-center gap-0.5 hover:text-foreground">BPM {sortIcon("bpm")}</button>
              </th>
              <th className="px-2 py-1.5 text-right">
                <button type="button" onClick={() => toggleSort("len")} className="inline-flex items-center gap-0.5 hover:text-foreground">Len {sortIcon("len")}</button>
              </th>
              <th className="px-2 py-1.5 text-right">Combo</th>
              <th className="px-2 py-1.5 text-right">
                <button type="button" onClick={() => toggleSort("cs")} className="inline-flex items-center gap-0.5 hover:text-foreground">CS {sortIcon("cs")}</button>
              </th>
              <th className="px-2 py-1.5 text-right">
                <button type="button" onClick={() => toggleSort("ar")} className="inline-flex items-center gap-0.5 hover:text-foreground">AR {sortIcon("ar")}</button>
              </th>
              <th className="px-2 py-1.5 text-right">
                <button type="button" onClick={() => toggleSort("od")} className="inline-flex items-center gap-0.5 hover:text-foreground">OD {sortIcon("od")}</button>
              </th>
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
                  <td className="px-2 py-1.5 text-center">
                    <a
                      href={`osu://b/${m.beatmap_id}`}
                      title="osu!direct — abrir a dificuldade no osu!"
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-secondary"
                    >
                      <Download className="h-3 w-3" /> osu!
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
                    <SkillsetCell map={m} onUpdate={onUpdate} />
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