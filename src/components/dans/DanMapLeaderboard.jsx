import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import PlayableBanner from "@/components/pool/PlayableBanner";
import RequirementBadge from "./RequirementBadge";
import DanMapPicker from "./DanMapPicker";
import { meetsRequirement, isPreferredDanScore } from "@/lib/danRanking";
import { formatScore, formatAcc } from "@/lib/danFormat";
import { MOD_TONES } from "@/lib/modColors";
import { fmtSr, resolveModdedAttrs } from "@/lib/poolConstants";

// Per-map leaderboard. Every submitted score on every pool map, ranked by
// raw score — no 10-map floor and no requirement filter, so partial runs and
// unmet-requirement scores still show (the latter flagged in the Req column).
export default function DanMapLeaderboard({ maps, scores, session }) {
  const [selectedId, setSelectedId] = useState(maps[0]?.id ?? null);

  // Snap back to the first map when the pool changes.
  useEffect(() => {
    setSelectedId(maps[0]?.id ?? null);
  }, [maps]);

  const { rowsByMap } = useMemo(() => {
    const mapById = new Map(maps.map(map => [String(map.id), map]));
    const best = new Map();
    for (const s of scores) {
      if (s.enabled === false) continue;
      const k = `${s.osu_user_id}|${s.pool_map_id}`;
      const prev = best.get(k);
      if (isPreferredDanScore(s, prev, mapById.get(String(s.pool_map_id)))) best.set(k, s);
    }
    const rowsByMap = new Map();
    for (const s of best.values()) {
      const k = String(s.pool_map_id);
      if (!rowsByMap.has(k)) rowsByMap.set(k, []);
      rowsByMap.get(k).push(s);
    }
    for (const arr of rowsByMap.values())
      arr.sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || (b.accuracy ?? 0) - (a.accuracy ?? 0));
    return { rowsByMap };
  }, [scores, maps]);

  const counts = useMemo(
    () => new Map([...rowsByMap].map(([k, v]) => [k, v.length])),
    [rowsByMap]
  );

  if (!maps.length) return null;
  const map = maps.find((m) => String(m.id) === String(selectedId)) || maps[0];
  const rows = rowsByMap.get(String(map.id)) || [];
  const hasReq = !!map.requirement_type && map.requirement_type !== "none";
  const { modded, base } = resolveModdedAttrs(map);
  const attrs = modded || base || {};
  const sr = map.modded_sr ?? attrs.sr ?? map.base_sr;
  const tone = MOD_TONES[map.mod] || MOD_TONES.NM;

  return (
    <div className="space-y-3">
      <DanMapPicker maps={maps} counts={counts} selectedId={map.id} onSelect={setSelectedId} />

      <div className="rounded-xl border border-border bg-card/40">
        {/* Selected map header */}
        <div className="flex items-center gap-4 border-b border-border p-4">
          <PlayableBanner map={map} className="h-16 w-28 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-secondary-foreground">
                {map.slot}
              </span>
              <span className={"rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold " + tone}>
                {map.mod || "NM"}
              </span>
              <RequirementBadge map={map} />
            </div>
            <a
              href={`https://osu.ppy.sh/beatmaps/${map.beatmap_id}`}
              target="_blank"
              rel="noreferrer"
              className="mt-1 line-clamp-1 text-sm font-semibold hover:underline"
            >
              {[map.artist, map.title].filter(Boolean).join(" - ")}
            </a>
            <p className="line-clamp-1 text-xs text-muted-foreground">
              [{map.version || "—"}] · {fmtSr(sr)} · {rows.length} submissão(ões)
            </p>
          </div>
        </div>

        {/* Scores */}
        {rows.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-muted-foreground">
            Nenhuma submissão neste mapa ainda.
          </div>
        ) : (
          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="sticky top-0 z-10 bg-secondary text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-1.5">#</th>
                  <th className="px-2 py-1.5">Jogador</th>
                  <th className="px-2 py-1.5 text-right">Score</th>
                  <th className="px-2 py-1.5 text-right">Acc</th>
                  <th className="px-2 py-1.5 text-center">FC</th>
                  {hasReq && <th className="px-2 py-1.5 text-center">Req</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((s, i) => {
                  const me = session?.osu_user_id && String(s.osu_user_id) === String(session.osu_user_id);
                  return (
                    <tr
                      key={s.id}
                      className={"border-b border-border/40 hover:bg-secondary/20 " + (me ? "bg-primary/5" : "")}
                    >
                      <td className="px-3 py-1.5 font-mono text-xs font-bold">{i + 1}</td>
                      <td className="px-2 py-1.5">
                        <div className="flex items-center gap-2">
                          {s.avatar_url && (
                            <Image src={s.avatar_url} alt={s.username} className="h-6 w-6 rounded-full" fittingType="fill" />
                          )}
                          <Link to={`/player/${s.osu_user_id}`} className="text-sm font-medium hover:underline">
                            {s.username || s.osu_user_id}
                          </Link>
                        </div>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-xs font-semibold">
                        {formatScore(s.score)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-xs">
                        {s.accuracy != null ? formatAcc(s.accuracy) : "—"}
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        {s.fc ? (
                          <span className="rounded bg-primary/15 px-1 font-mono text-[9px] font-bold text-primary">
                            FC
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground/40">—</span>
                        )}
                      </td>
                      {hasReq && (
                        <td className="px-2 py-1.5 text-center">
                          {meetsRequirement(s, map) ? (
                            <CheckCircle2 className="mx-auto h-3.5 w-3.5 text-accent" />
                          ) : (
                            <XCircle className="mx-auto h-3.5 w-3.5 text-muted-foreground/40" />
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}