import { fmtSr, fmtAttr1, fmtBpm, fmtLength, resolveModdedAttrs } from "@/lib/poolConstants";
import PlayableBanner from "@/components/pool/PlayableBanner";

const MOD_TONES = {
  NM: "border-blue-400/50 text-blue-500 dark:text-blue-300",
  HD: "border-yellow-400/50 text-yellow-500 dark:text-yellow-300",
  HR: "border-red-400/50 text-red-500 dark:text-red-300",
  DT: "border-purple-400/50 text-purple-500 dark:text-purple-300",
  FL: "border-amber-400/50 text-amber-500 dark:text-amber-300",
  EZ: "border-emerald-400/50 text-emerald-500 dark:text-emerald-300",
  FM: "border-primary/50 text-primary",
};

// A single assembly map row.
function MapRow({ m }) {
  const { modded, base } = resolveModdedAttrs(m);
  const attrs = modded || base || {};
  const sr = m.modded_sr ?? attrs.sr ?? m.base_sr;
  const tone = MOD_TONES[m.mod] || MOD_TONES.NM;

  return (
    <tr className="border-b border-border/50 transition-colors hover:bg-secondary/20">
      <td className="px-3 py-2.5">
        <span className="inline-block rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-tight text-secondary-foreground">
          {m.slot}
        </span>
      </td>
      <td className="px-2 py-2.5">
        <span className={"inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold " + tone}>
          {m.mod || "NM"}
        </span>
      </td>
      <td className="px-2 py-2">
        <PlayableBanner map={m} className="h-9 w-16 rounded" />
      </td>
      <td className="px-3 py-2.5">
        <a
          href={`https://osu.ppy.sh/beatmaps/${m.beatmap_id}`}
          target="_blank"
          rel="noreferrer"
          className="font-mono text-xs text-primary hover:underline"
        >
          {m.beatmap_id}
        </a>
      </td>
      <td className="px-3 py-2.5">
        <div className="line-clamp-1 text-sm font-medium">{[m.artist, m.title].filter(Boolean).join(" - ")}</div>
        <div className="line-clamp-1 text-xs text-muted-foreground">[{m.version || "—"}]</div>
      </td>
      <td className="px-3 py-2.5">
        <div className="flex flex-wrap gap-1">
          {m.skillset && <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">{m.skillset}</span>}
          {m.secondary_skillset && <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">{m.secondary_skillset}</span>}
          {!m.skillset && !m.secondary_skillset && <span className="text-xs text-muted-foreground/50">—</span>}
        </div>
      </td>
      <td className="px-2 py-2.5 text-center font-mono text-xs">{fmtSr(sr)}</td>
      <td className="px-2 py-2.5 text-center font-mono text-xs">{fmtBpm(attrs.bpm)}</td>
      <td className="px-2 py-2.5 text-center font-mono text-xs">{fmtLength(attrs.length)}</td>
      <td className="px-2 py-2.5 text-center font-mono text-xs">{fmtAttr1(attrs.cs)}</td>
      <td className="px-2 py-2.5 text-center font-mono text-xs">{fmtAttr1(attrs.ar)}</td>
      <td className="px-2 py-2.5 text-center font-mono text-xs">{fmtAttr1(attrs.od)}</td>
    </tr>
  );
}

// Public mappool table — slot / mod / banner / id / beatmap / SR / BPM / length / CS / AR / OD.
export default function MappoolTable({ maps }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card/40">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="border-b border-border bg-secondary/40 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-2">Slot</th>
            <th className="px-2 py-2">Mod</th>
            <th className="px-2 py-2">Banner</th>
            <th className="px-3 py-2">ID</th>
            <th className="px-3 py-2">Beatmap</th>
            <th className="px-3 py-2">Skillset</th>
            <th className="px-2 py-2 text-center">★</th>
            <th className="px-2 py-2 text-center">BPM</th>
            <th className="px-2 py-2 text-center">Duração</th>
            <th className="px-2 py-2 text-center">CS</th>
            <th className="px-2 py-2 text-center">AR</th>
            <th className="px-2 py-2 text-center">OD</th>
          </tr>
        </thead>
        <tbody>
          {maps.map((m) => (
            <MapRow key={m.id} m={m} />
          ))}
        </tbody>
      </table>
    </div>
  );
}