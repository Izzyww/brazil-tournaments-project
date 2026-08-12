import { useState } from "react";
import { Loader2, Plus, Trash2, Ban } from "lucide-react";
import PoolSelect from "@/components/PoolSelect";
import { MODS, resolveModdedAttrs, fmtSr, fmtLength } from "@/lib/poolConstants";

const MOD_OPTIONS = MODS.map((m) => ({ value: m, label: m }));

// The Suggestions tab: a dense spreadsheet of suggested maps. Add by beatmap id,
// then inline-tag primary/secondary skillset, mod, and pooler notes. Map stats
// (sr/bpm/len/combo/cs/ar/od) are read-only from the fetched attributes.
export default function SuggestionsSheet({ pool, config, suggestions, onAdd, onUpdate, onRemove, adding }) {
  const [beatmapId, setBeatmapId] = useState("");
  const [mod, setMod] = useState("NM");

  const skillsetOptions = [
    { value: "", label: "—" },
    ...config.skillsets.map((s) => ({ value: s.id, label: `${s.id} — ${s.name}` })),
  ];

  const submit = () => {
    const id = beatmapId.replace(/\D/g, "");
    if (!id) return;
    onAdd(id, mod);
    setBeatmapId("");
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-card/40 p-3">
        <div>
          <label className="text-[11px] text-muted-foreground">Beatmap ID</label>
          <input
            value={beatmapId}
            onChange={(e) => setBeatmapId(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="4864424"
            className="mt-0.5 w-40 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="text-[11px] text-muted-foreground">Mod</label>
          <PoolSelect value={mod} onChange={setMod} options={MOD_OPTIONS} className="mt-0.5 w-28" size="sm" />
        </div>
        <button
          onClick={submit}
          disabled={adding || !beatmapId}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Adicionar sugestão
        </button>
        <span className="ml-auto text-xs text-muted-foreground">{suggestions.length} sugestões</span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-background">
        <table className="w-full border-collapse text-xs">
          <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-2 py-1.5">Map ID</th>
              <th className="min-w-[200px] px-2 py-1.5">Beatmap</th>
              <th className="px-2 py-1.5">Mod</th>
              <th className="px-2 py-1.5">Primary</th>
              <th className="px-2 py-1.5">Secondary</th>
              <th className="min-w-[160px] px-2 py-1.5">Pooler notes</th>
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
                <td colSpan={14} className="px-4 py-10 text-center text-muted-foreground">
                  Nenhuma sugestão. Cole um beatmap ID acima para começar.
                </td>
              </tr>
            )}
            {suggestions.map((m) => {
              const { modded, base } = resolveModdedAttrs(m);
              return (
                <tr key={m.id} className={"border-t border-border/50 hover:bg-secondary/20 " + (m.disallowed ? "bg-destructive/5" : "")}>
                  <td className="px-2 py-1.5">
                    <a href={`https://osu.ppy.sh/beatmaps/${m.beatmap_id}`} target="_blank" rel="noreferrer" className="font-mono text-primary hover:underline">
                      {m.beatmap_id}
                    </a>
                  </td>
                  <td className="px-2 py-1.5">
                    <div className="max-w-[220px] truncate font-medium" title={`${m.artist} - ${m.title}`}>{m.artist} — {m.title}</div>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <span className="truncate" title={m.version}>[{m.version}]</span>
                      {m.disallowed && <Ban className="text-destructive" />}
                    </div>
                  </td>
                  <td className="px-2 py-1.5">
                    <PoolSelect value={m.mod || "NM"} onChange={(v) => onUpdate(m.id, { mod: v })} options={MOD_OPTIONS} className="w-20" size="sm" />
                  </td>
                  <td className="px-2 py-1.5">
                    <PoolSelect value={m.skillset || ""} onChange={(v) => onUpdate(m.id, { skillset: v, weights: v ? { [v]: 1 } : {} })} options={skillsetOptions} className="w-48" placeholder="Primary skillset" size="sm" />
                  </td>
                  <td className="px-2 py-1.5">
                    <PoolSelect value={m.secondary_skillset || ""} onChange={(v) => onUpdate(m.id, { secondary_skillset: v })} options={skillsetOptions} className="w-48" placeholder="Secondary" size="sm" />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      defaultValue={m.notes || ""}
                      onBlur={(e) => onUpdate(m.id, { notes: e.target.value })}
                      placeholder="—"
                      className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 hover:border-border focus:border-input focus:bg-background"
                    />
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtSr(m.modded_sr ?? m.base_sr)}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{modded?.bpm ?? base.bpm ?? "–"}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{modded?.length != null ? fmtLength(modded.length) : base.length != null ? fmtLength(base.length) : "–"}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-muted-foreground">{base.combo ?? "–"}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{modded?.cs ?? base.cs ?? "–"}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{modded?.ar ?? base.ar ?? "–"}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-foreground">{modded?.od ?? base.od ?? "–"}</td>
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