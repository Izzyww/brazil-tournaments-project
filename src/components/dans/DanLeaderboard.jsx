import { useMemo } from "react";
import { Trophy } from "lucide-react";
import { Image } from "@/components/ui/image";

// Whether a submitted score satisfies a map's completion gate.
function meetsRequirement(rec, map) {
  if (!rec) return false;
  const t = map.requirement_type;
  if (!t || t === "none") return rec.score != null;
  if (t === "fc") return !!rec.fc;
  if (t === "min_score") return (rec.score ?? 0) >= (map.min_score ?? 0);
  if (t === "min_score_acc")
    return (rec.score ?? 0) >= (map.min_score ?? 0) && (rec.accuracy ?? 0) >= (map.min_acc ?? 0);
  return true;
}

// Per-pool leaderboard: aggregates each user's best score per map, ranks by
// total score descending, and flags who completed every map's requirement.
export default function DanLeaderboard({ maps, scores }) {
  const rows = useMemo(() => {
    const byUser = new Map();
    for (const s of scores) {
      if (s.enabled === false) continue;
      const key = String(s.osu_user_id);
      if (!byUser.has(key)) {
        byUser.set(key, {
          osu_user_id: key,
          username: s.username,
          avatar_url: s.avatar_url,
          byMap: new Map(),
        });
      }
      const u = byUser.get(key);
      // keep best score per map
      const prev = u.byMap.get(s.pool_map_id);
      if (!prev || (s.score ?? 0) > (prev.score ?? 0)) u.byMap.set(s.pool_map_id, s);
    }
    const total = maps.length;
    const out = [];
    for (const u of byUser.values()) {
      let totalScore = 0;
      let completed = 0;
      for (const m of maps) {
        const rec = u.byMap.get(m.id);
        if (rec) totalScore += rec.score ?? 0;
        if (meetsRequirement(rec, m)) completed += 1;
      }
      out.push({ ...u, totalScore, completed, totalMaps: total, done: completed === total && total > 0 });
    }
    out.sort((a, b) => b.totalScore - a.totalScore || b.completed - a.completed);
    return out;
  }, [maps, scores]);

  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-10 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
          <Trophy className="h-5 w-5 text-primary" />
        </div>
        <h3 className="font-heading text-lg font-bold">Sem submissões ainda</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Seja o primeiro a submeter scores para este skillset e aparecer no ranking.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card/40">
      <div className="border-b border-border px-4 py-3">
        <h3 className="font-heading text-base font-bold tracking-tight">Leaderboard</h3>
        <p className="text-xs text-muted-foreground">{rows.length} jogador(es) · ordenado por score total</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-secondary/40 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Jogador</th>
              <th className="px-3 py-2 text-right">Score total</th>
              <th className="px-3 py-2 text-center">Mapas</th>
              <th className="px-3 py-2 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.osu_user_id} className="border-b border-border/50 transition-colors hover:bg-secondary/20">
                <td className="px-3 py-2.5 font-mono text-xs font-bold">
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    {r.avatar_url && (
                      <Image src={r.avatar_url} alt={r.username} className="h-7 w-7 rounded-full" fittingType="fill" />
                    )}
                    <a
                      href={`https://osu.ppy.sh/users/${r.osu_user_id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-medium hover:underline"
                    >
                      {r.username || r.osu_user_id}
                    </a>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-sm font-semibold">
                  {r.totalScore.toLocaleString("en-US")}
                </td>
                <td className="px-3 py-2.5 text-center font-mono text-xs">
                  {r.completed}/{r.totalMaps}
                </td>
                <td className="px-3 py-2.5 text-center">
                  {r.done ? (
                    <span className="inline-block rounded border border-accent/50 px-1.5 py-0.5 text-[10px] font-bold text-accent">
                      Completo
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground/50">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}