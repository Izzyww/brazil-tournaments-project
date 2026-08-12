import { useMemo, useState } from "react";
import { ArrowRightToLine, Ban } from "lucide-react";
import { Image } from "@/components/ui/image";
import PoolSelect from "@/components/PoolSelect";
import { resolveModdedAttrs, fmtSr, fmtLength } from "@/lib/poolConstants";

// Left panel of the Master Pool: lists the pool's suggestions (maps with no
// slot assigned), filterable by primary skillset. Each row can be quick-assigned
// to the next empty slot of its skillset in the assembly.
export default function BeatmapSearch({ suggestions, slots, filledSlots, onAssign, loadingAssignId }) {
  const [filter, setFilter] = useState("all");

  const skillsetOptions = useMemo(() => {
    const used = new Set(suggestions.map((m) => m.skillset).filter(Boolean));
    return [
      { value: "all", label: "Todas as sugestões" },
      ...[...used].map((s) => ({ value: s, label: s })),
    ];
  }, [suggestions]);

  const filtered = useMemo(() => {
    if (filter === "all") return suggestions;
    return suggestions.filter((m) => m.skillset === filter);
  }, [suggestions, filter]);

  const nextEmptySlot = (skillset) =>
    slots.find((sl) => sl.skillset === skillset && !filledSlots.includes(sl.label));

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-bold tracking-tight">Beatmap Search</h3>
        <span className="text-[11px] text-muted-foreground">{filtered.length} sugestões</span>
      </div>
      <PoolSelect
        value={filter}
        onChange={setFilter}
        options={skillsetOptions}
        className="mb-2 w-full"
        size="sm"
      />

      <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-border bg-background">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            Nenhuma sugestão ainda. Adicione mapas na aba <span className="font-semibold">Sugestões</span>.
          </div>
        ) : (
          <table className="w-full border-collapse text-xs">
            <tbody>
              {filtered.map((m) => {
                const { modded, base } = resolveModdedAttrs(m);
                const bpm = modded?.bpm ?? base.bpm;
                const len = modded?.length ?? base.length;
                const target = nextEmptySlot(m.skillset);
                const cover = m.cover?.card || m.cover?.list || m.cover?.cover;
                return (
                  <tr key={m.id} className="border-b border-border/50 hover:bg-secondary/30">
                    <td className="px-2 py-1.5 align-middle">
                      {cover ? (
                        <Image src={cover} alt="" className="h-9 w-16 rounded object-cover" fittingType="fill" />
                      ) : (
                        <div className="h-9 w-16 rounded bg-secondary" />
                      )}
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <a
                        href={`https://osu.ppy.sh/beatmaps/${m.beatmap_id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="block max-w-[150px] truncate text-primary hover:underline"
                        title={`${m.artist} - ${m.title}`}
                      >
                        {m.artist} — {m.title}
                      </a>
                      <div className="truncate text-[10px] text-muted-foreground" title={m.version}>
                        [{m.version}]
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                        <span className="font-mono">{m.mod || "NM"}</span>
                        <span>·</span>
                        <span className="font-mono">{fmtSr(m.modded_sr ?? m.base_sr)}★</span>
                        <span>·</span>
                        <span className="font-mono">{bpm ?? "–"} bpm</span>
                        <span>·</span>
                        <span className="font-mono">{len != null ? fmtLength(len) : "–"}</span>
                        {m.skillset && <><span>·</span><span className="font-semibold text-foreground">{m.skillset}</span></>}
                        {m.disallowed && <span className="text-destructive"><Ban className="ml-0.5 inline h-2.5 w-2.5" /></span>}
                      </div>
                    </td>
                    <td className="px-1 py-1.5 align-middle text-right">
                      <button
                        type="button"
                        disabled={!target || loadingAssignId === m.id}
                        onClick={() => onAssign(m, target)}
                        title={target ? `Atribuir ao slot ${target.label}` : `Nenhum slot vazio para ${m.skillset || "essa skillset"}`}
                        className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-primary hover:text-primary-foreground disabled:opacity-40"
                      >
                        {loadingAssignId === m.id ? "…" : <>{target ? target.label : "sem slot"} <ArrowRightToLine className="h-3 w-3" /></>}
                      </button>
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