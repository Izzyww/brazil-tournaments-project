import { useMemo } from "react";
import { Trophy } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Link } from "react-router-dom";
import { computePoolRanking } from "@/lib/danRanking";
import { formatAcc } from "@/lib/danFormat";

// Per-pool leaderboard: acc-weighted points (z-score -> arcsine impact * acc
// multiplier), ranked descending. Only players who submitted every map appear.
export default function DanLeaderboard({ maps, scores }) {
  const { rows } = useMemo(() => computePoolRanking(maps, scores), [maps, scores]);

  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-10 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
          <Trophy className="h-5 w-5 text-primary" />
        </div>
        <h3 className="font-heading text-lg font-bold">Sem submissões ainda</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Ninguém completou todos os mapas ainda. Preencha todos os mapas para entrar no ranking.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card/40">
      <div className="border-b border-border px-4 py-3">
        <h3 className="font-heading text-base font-bold tracking-tight">Leaderboard</h3>
        <p className="text-xs text-muted-foreground">{rows.length} jogador(es) · ordenado por pontos (acc ajustada) · só conta quem preencheu todos os mapas</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-secondary/40 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Jogador</th>
              <th className="px-3 py-2 text-right">Pontos</th>
              <th className="px-3 py-2 text-center">Acc média</th>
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
                    <Link
                      to={`/player/${r.osu_user_id}`}
                      className="text-sm font-medium hover:underline"
                    >
                      {r.username || r.osu_user_id}
                    </Link>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-sm font-semibold">
                  {r.points.toFixed(2)}<span className="text-muted-foreground">/{r.maxPoints}</span>
                </td>
                <td className="px-3 py-2.5 text-center font-mono text-xs">
                  {formatAcc(r.avgAcc)}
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