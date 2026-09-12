import { useMemo, useState } from "react";
import { ArrowRightToLine, Ban, Download, Loader2, Search } from "lucide-react";
import { resolveModdedAttrs, fmtSr, fmtLength } from "@/lib/poolConstants";
import PlayableBanner from "@/components/pool/PlayableBanner";
import ModBadge from "@/components/admin/pool/ModBadge";

// Top-weighted skillset on a map (used to pick which slot to quick-assign to).
function topSkill(m) {
  const w = m.weights || {};
  let best = null;
  let bv = 0;
  for (const [k, v] of Object.entries(w)) {
    if (Number(v) > bv) {
      bv = Number(v);
      best = k;
    }
  }
  return best;
}

// Left panel of the Master Pool: lists the pool's suggestions, filterable by
// skillset (maps that have a weight > 0 for that skillset). Each row can be
// quick-assigned to the next empty slot of its top-weighted skillset.
export default function BeatmapSearch({ suggestions, config, slots, filledSlots, onAssign, loadingAssignId, danMode, onDanAdd, loadingDanId }) {
  const [filter, setFilter] = useState("all");
  const [modFilter, setModFilter] = useState("all");
  const [query, setQuery] = useState("");

  const skillsetOptions = useMemo(() => {
    const used = new Set();
    for (const m of suggestions) {
      for (const [k, v] of Object.entries(m.weights || {})) if (Number(v) > 0) used.add(k);
      if (m.skillset) used.add(m.skillset);
    }
    return [
      { value: "all", label: "Todas as sugestões" },
      ...[...used].map((s) => ({ value: s, label: s })),
    ];
  }, [suggestions]);

  const modOptions = useMemo(() => {
    const used = new Set();
    for (const m of suggestions) used.add(m.mod || "NM");
    return [
      { value: "all", label: "Todos os mods" },
      ...[...used].map((m) => ({ value: m, label: m })),
    ];
  }, [suggestions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return suggestions.filter((m) => {
      if (
        filter !== "all" &&
        !(Number(m.weights?.[filter]) > 0) &&
        String(m.skillset || "").toUpperCase() !== filter.toUpperCase() &&
        String(m.secondary_skillset || "").toUpperCase() !== filter.toUpperCase()
      )
        return false;
      if (modFilter !== "all" && (m.mod || "NM") !== modFilter) return false;
      if (q) {
        const hay = `${m.artist} ${m.title} ${m.version} ${m.beatmap_id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [suggestions, filter, modFilter, query]);

  // Alvo do "mover para o assembly": o primeiro slot vazio da skillset do mapa
  // (pelos valores, ou pela tag de skillset), caindo para o primeiro slot vazio
  // qualquer — assim um clique sempre move o mapa, como no pool de Dan.
  const nextEmptySlot = (m) => {
    const free = slots.filter((sl) => !filledSlots.includes(sl.label));
    if (!free.length) return null;
    const wanted = [topSkill(m), m.skillset, m.secondary_skillset]
      .filter(Boolean)
      .map((s) => String(s).toUpperCase());
    for (const w of wanted) {
      const hit = free.find((sl) => String(sl.skillset).toUpperCase() === w);
      if (hit) return hit;
    }
    return free[0];
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-bold tracking-tight">Beatmap Search</h3>
        <span className="text-[11px] text-muted-foreground">{filtered.length} sugestões</span>
      </div>
      <div className="mb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome do beatmap…"
            className="w-full rounded-md border border-input bg-background py-1.5 pl-8 pr-2.5 text-xs"
          />
        </div>
      </div>
      <div className="mb-2 grid grid-cols-2 gap-2">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs"
        >
          {skillsetOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select
          value={modFilter}
          onChange={(e) => setModFilter(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs font-mono"
        >
          {modOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-border bg-background">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            Nenhuma sugestão {filter !== "all" ? `com ${filter}` : ""}. Adicione mapas na aba <span className="font-semibold">Sugestões</span> e defina valores.
          </div>
        ) : (
          <table className="w-full border-collapse text-xs">
            <tbody>
              {filtered.map((m) => {
                const { modded, base } = resolveModdedAttrs(m);
                const bpm = modded?.bpm ?? base.bpm;
                const len = modded?.length ?? base.length;
                const target = nextEmptySlot(m);
                const chips = Object.entries(m.weights || {}).filter(([, v]) => Number(v) > 0).slice(0, 3);
                return (
                  <tr key={m.id} className="border-b border-border/50 hover:bg-secondary/30">
                    <td className="px-2 py-1.5 align-middle">
                      <PlayableBanner map={m} className="h-9 w-16 rounded" />
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <a
                        href={`https://osu.ppy.sh/beatmaps/${m.beatmap_id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="block max-w-[160px] truncate text-primary hover:underline"
                        title={`${m.artist} - ${m.title}`}
                      >
                        {m.artist} — {m.title}
                      </a>
                      <div className="truncate text-[10px] text-muted-foreground" title={m.version}>[{m.version}]</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
                        <ModBadge mod={m.mod} />
                        <span>·</span>
                        <span className="font-mono">{fmtSr(m.modded_sr ?? m.base_sr)}★</span>
                        <span>·</span>
                        <span className="font-mono">{bpm ?? "–"} bpm</span>
                        <span>·</span>
                        <span className="font-mono">{len != null ? fmtLength(len) : "–"}</span>
                        {m.disallowed && <Ban className="text-destructive" />}
                      </div>
                      {chips.length > 0 && (
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {chips.map(([k, v]) => (
                            <span key={k} className="rounded bg-primary/15 px-1 py-0.5 text-[9px] font-semibold text-primary">{k} {v}×</span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-1 py-1.5 align-middle text-right">
                      <a
                        href={`osu://b/${m.beatmap_id}`}
                        title="osu!direct — abrir a dificuldade no osu!"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-secondary"
                      >
                        <Download className="h-3 w-3" /> osu!
                      </a>
                    </td>
                    <td className="px-1 py-1.5 align-middle text-right">
                      {danMode ? (
                        <button
                          type="button"
                          disabled={loadingDanId === m.beatmap_id}
                          onClick={() => onDanAdd(m.beatmap_id)}
                          title="Carregar para o pool"
                          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
                        >
                          {loadingDanId === m.beatmap_id ? <Loader2 className="h-3 w-3 animate-spin" /> : <>carregar <ArrowRightToLine className="h-3 w-3" /></>}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!target || loadingAssignId === m.id}
                          onClick={() => onAssign(m, target)}
                          title={target ? `Atribuir ao slot ${target.label}` : "Nenhum slot vazio — aumente os slots na aba Config"}
                          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-primary hover:text-primary-foreground disabled:opacity-40"
                        >
                          {loadingAssignId === m.id ? "…" : <>{target ? target.label : "sem slot"} <ArrowRightToLine className="h-3 w-3" /></>}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}