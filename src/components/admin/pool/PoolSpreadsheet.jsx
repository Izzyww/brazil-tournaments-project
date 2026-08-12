import { useState, useMemo } from "react";
import { Trash2, Loader2, Ban, Inbox } from "lucide-react";
import { Image } from "@/components/ui/image";
import PoolSelect from "@/components/PoolSelect";
import {
  SKILLSETS,
  MODS,
  fmtSr,
  fmtLength,
  resolveModdedAttrs,
} from "@/lib/poolConstants";

const MOD_OPTIONS = MODS.map((m) => ({ value: m, label: m }));
const SKILLSET_OPTIONS = [
  { value: "", label: "— Inbox —" },
  ...SKILLSETS.map((s) => ({ value: s, label: s })),
];
const FILTER_OPTIONS = [
  { value: "all", label: "Todos os mapas" },
  { value: "inbox", label: "Sugestões (inbox)" },
  ...SKILLSETS.map((s) => ({ value: s, label: s })),
];

function Attr({ modded, base, decimals = 0 }) {
  if (modded == null && base == null) return <span className="text-muted-foreground">–</span>;
  const val = modded ?? base;
  const changed = base != null && modded != null && Math.abs(modded - base) > 0.05;
  return (
    <span className="font-mono text-xs">
      <span className="text-foreground">{decimals ? Number(val).toFixed(decimals) : val}</span>
      {changed && (
        <span className="ml-1 text-[10px] text-muted-foreground line-through">
          {decimals ? Number(base).toFixed(decimals) : base}
        </span>
      )}
    </span>
  );
}

// Spreadsheet-style table of every map in the pool (suggestions + assembly).
// Slot / skillset / mod are inline-editable; changing the mod re-fetches modded
// attributes. Mod-adjusted CS/AR/OD/HP/BPM/Len are shown with the base struck.
export default function PoolSpreadsheet({
  maps,
  loading,
  onUpdate,
  onRemove,
  onChangeMod,
  changingModId,
}) {
  const [filter, setFilter] = useState("all");

  const sorted = useMemo(() => {
    const rows = [...maps];
    rows.sort((a, b) => {
      const sa = a.skillset || "ZZZ";
      const sb = b.skillset || "ZZZ";
      if (sa !== sb) return sa < sb ? -1 : 1;
      return (a.slot || "").localeCompare(b.slot || "");
    });
    return rows;
  }, [maps]);

  const filtered = useMemo(() => {
    if (filter === "all") return sorted;
    if (filter === "inbox") return sorted.filter((m) => !m.skillset);
    return sorted.filter((m) => m.skillset === filter);
  }, [sorted, filter]);

  const commitSlot = (m, val) => {
    const next = val.trim().toUpperCase();
    if (next === (m.slot || "")) return;
    onUpdate(m.id, { slot: next });
  };
  const commitSkillset = (m, val) => {
    if (val === (m.skillset || "")) return;
    onUpdate(m.id, { skillset: val, weights: val ? { [val]: 1 } : {} });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <PoolSelect
          value={filter}
          onChange={setFilter}
          options={FILTER_OPTIONS}
          className="w-48"
          size="sm"
        />
        <span className="text-xs text-muted-foreground">
          {filtered.length} de {maps.length} mapas
        </span>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {maps.length === 0
            ? "Nenhum mapa ainda. Adicione um beatmap abaixo."
            : "Nenhum mapa neste filtro."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-background">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-secondary/60 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="sticky left-0 z-10 bg-secondary/60 px-2 py-2 text-center">#</th>
                <th className="px-2 py-2">Slot</th>
                <th className="px-2 py-2">Skillset</th>
                <th className="px-2 py-2">Mod</th>
                <th className="min-w-[220px] px-2 py-2">Beatmap</th>
                <th className="px-2 py-2 text-right">SR</th>
                <th className="px-2 py-2 text-right">BPM</th>
                <th className="px-2 py-2 text-right">Len</th>
                <th className="px-2 py-2 text-right">CS</th>
                <th className="px-2 py-2 text-right">AR</th>
                <th className="px-2 py-2 text-right">OD</th>
                <th className="px-2 py-2 text-right">HP</th>
                <th className="px-2 py-2 text-right">Combo</th>
                <th className="px-2 py-2">Sugestor</th>
                <th className="px-2 py-2 text-center"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m, i) => {
                const { base, modded, isModded } = resolveModdedAttrs(m);
                const cover = m.cover?.card || m.cover?.list || m.cover?.cover;
                const srChanged =
                  m.modded_sr != null && m.base_sr != null && Math.abs(m.modded_sr - m.base_sr) > 0.005;
                const disallowed = m.disallowed;
                return (
                  <tr
                    key={m.id}
                    className={
                      "border-t border-border/60 hover:bg-secondary/30 " +
                      (disallowed ? "bg-destructive/5" : "")
                    }
                  >
                    <td className="sticky left-0 z-10 bg-background px-2 py-1.5 text-center font-mono text-[11px] text-muted-foreground">
                      {i + 1}
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        defaultValue={m.slot || ""}
                        onBlur={(e) => commitSlot(m, e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
                        placeholder="—"
                        className="w-20 rounded border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs hover:border-border focus:border-input focus:bg-background"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <PoolSelect
                        value={m.skillset || ""}
                        onChange={(v) => commitSkillset(m, v)}
                        options={SKILLSET_OPTIONS}
                        placeholder="—"
                        className="w-32"
                        size="sm"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <PoolSelect
                        value={m.mod || "NM"}
                        onChange={(v) => onChangeMod(m, v)}
                        options={MOD_OPTIONS}
                        className="w-20"
                        size="sm"
                      />
                      {changingModId === m.id && (
                        <Loader2 className="ml-1 inline h-3 w-3 animate-spin text-muted-foreground" />
                      )}
                    </td>
                    <td className="min-w-[220px] px-2 py-1.5">
                      <div className="flex items-center gap-2">
                        {cover && (
                          <Image
                            src={cover}
                            alt=""
                            className="h-9 w-16 shrink-0 rounded object-cover"
                            fittingType="fill"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {!m.slot && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-secondary px-1 py-0.5 text-[9px] font-semibold text-muted-foreground">
                                <Inbox className="h-2.5 w-2.5" /> inbox
                              </span>
                            )}
                            {disallowed && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-destructive/10 px-1 py-0.5 text-[9px] font-semibold text-destructive">
                                <Ban className="h-2.5 w-2.5" /> restrito
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs font-semibold" title={`${m.artist} - ${m.title}`}>
                            {m.artist} — {m.title}
                          </div>
                          <div className="truncate text-[11px] text-muted-foreground" title={m.version}>
                            [{m.version}]
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {fmtSr(m.modded_sr ?? m.base_sr)}
                      </span>
                      {srChanged && (
                        <span className="ml-1 text-[10px] text-muted-foreground line-through">
                          {fmtSr(m.base_sr)}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <Attr modded={modded?.bpm} base={base.bpm} />
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <span className="font-mono text-xs text-foreground">
                        {modded?.length != null ? fmtLength(modded.length) : base.length != null ? fmtLength(base.length) : "–"}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-right"><Attr modded={modded?.cs} base={base.cs} decimals={1} /></td>
                    <td className="px-2 py-1.5 text-right"><Attr modded={modded?.ar} base={base.ar} decimals={1} /></td>
                    <td className="px-2 py-1.5 text-right"><Attr modded={modded?.od} base={base.od} decimals={1} /></td>
                    <td className="px-2 py-1.5 text-right"><Attr modded={modded?.hp} base={base.hp} decimals={1} /></td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs text-muted-foreground">
                      {m.cached_attrs?.combo ?? "–"}
                    </td>
                    <td className="px-2 py-1.5 text-xs text-muted-foreground">
                      {m.suggestor_name || "—"}
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <button
                        onClick={() => onRemove(m)}
                        className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label="Remover mapa"
                        title="Remover do pool"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}