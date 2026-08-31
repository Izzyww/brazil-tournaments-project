import { fmtSr, fmtBpm, fmtLength, resolveModdedAttrs } from "@/lib/poolConstants";
import PlayableBanner from "@/components/pool/PlayableBanner";
import RequirementBadge from "./RequirementBadge";
import DanReplayUpload from "./DanReplayUpload";

const MOD_TONES = {
  NM: "border-blue-400/50 text-blue-500 dark:text-blue-300",
  HD: "border-yellow-400/50 text-yellow-500 dark:text-yellow-300",
  HR: "border-red-400/50 text-red-500 dark:text-red-300",
  DT: "border-purple-400/50 text-purple-500 dark:text-purple-300",
  FL: "border-amber-400/50 text-amber-500 dark:text-amber-300",
  EZ: "border-emerald-400/50 text-emerald-500 dark:text-emerald-300",
  FM: "border-primary/50 text-primary",
};

function MapRow({ m, dan, pool, myScore, onSaved, session }) {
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
      <td className="px-2 py-2.5 text-center font-mono text-xs">{fmtSr(sr)}</td>
      <td className="px-2 py-2.5 text-center font-mono text-xs">{fmtBpm(attrs.bpm)}</td>
      <td className="px-2 py-2.5 text-center font-mono text-xs">{fmtLength(attrs.length)}</td>
      <td className="px-2 py-2.5 text-center"><RequirementBadge map={m} /></td>
      <td className="px-3 py-2.5 text-right">
        <DanReplayUpload map={m} dan={dan} pool={pool} myScore={myScore} onSaved={onSaved} session={session} />
      </td>
    </tr>
  );
}

export default function DanMapList({ maps, dan, pool, myScores = {}, onSaved, session }) {
  if (!maps.length) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-12 text-center text-sm text-muted-foreground">
        Este skillset ainda não tem mapas montados.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card/40">
      <table className="w-full min-w-[860px] border-collapse text-left">
        <thead>
          <tr className="border-b border-border bg-secondary/40 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-2">Slot</th>
            <th className="px-2 py-2">Mod</th>
            <th className="px-2 py-2">Banner</th>
            <th className="px-3 py-2">ID</th>
            <th className="px-3 py-2">Beatmap</th>
            <th className="px-2 py-2 text-center">★</th>
            <th className="px-2 py-2 text-center">BPM</th>
            <th className="px-2 py-2 text-center">Duração</th>
            <th className="px-2 py-2 text-center">Req</th>
            <th className="px-3 py-2 text-right">Replay</th>
          </tr>
        </thead>
        <tbody>
          {maps.map((m) => (
            <MapRow key={m.id} m={m} dan={dan} pool={pool} myScore={myScores[m.id]} onSaved={onSaved} session={session} />
          ))}
        </tbody>
      </table>
    </div>
  );
}