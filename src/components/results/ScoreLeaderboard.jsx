import { Image } from "@/components/ui/image";
import { Info } from "lucide-react";
import { avatarUrl } from "@/lib/tryouts2025";
import { Link } from "react-router-dom";

function MiniAvatar({ p }) {
  const av = p.avatar_url || avatarUrl(p.osu_id);
  return (
    <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-border">
      {av ? (
        <Image src={av} alt={p.name} className="h-full w-full object-cover" fittingType="fill" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-secondary text-[11px] font-bold text-muted-foreground">
          {p.name ? p.name.charAt(0).toUpperCase() : "?"}
        </div>
      )}
    </div>
  );
}

export default function ScoreLeaderboard({ data, partialInfo }) {
  const isCustom = data?.kind === "custom";
  const isAvg = data?.kind === "avg";
  // For qualifiers (avg) the stored rank may be stale; rank live by média so
  // existing imports don't need re-processing after the metric changed.
  const players = (data?.players || []).slice();
  if (isAvg) {
    players.sort((a, b) => (b.avg || 0) - (a.avg || 0));
  } else {
    players.sort((a, b) => (a.rank || 0) - (b.rank || 0));
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card/40 backdrop-blur">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/30 text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="px-3 py-3 text-left font-semibold">#</th>
              <th className="px-3 py-3 text-left font-semibold">Jogador</th>
              {isCustom ? (
                <th className="px-3 py-3 text-right font-semibold">Pontos</th>
              ) : isAvg ? (
                <th className="px-3 py-3 text-right font-semibold">Média</th>
              ) : (
                <>
                  <th className="px-3 py-3 text-right font-semibold">Score</th>
                  <th className="px-3 py-3 text-right font-semibold">Média</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {players.map((p, i) => {
              const partial = partialInfo?.[p.name];
              return (
                <tr
                  key={i}
                  className={`border-b border-border/50 transition-colors hover:bg-secondary/20 ${
                    p.rank === 1 || i === 0 ? "bg-primary/5" : ""
                  } ${partial ? "opacity-50 saturate-50" : ""}`}
                >
                  <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{isAvg ? i + 1 : p.rank || i + 1}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <MiniAvatar p={p} />
                      {p.osu_id ? (
                        <Link
                          to={`/player/${p.osu_id}`}
                          className="font-heading text-sm font-extrabold leading-tight hover:text-primary"
                        >
                          {p.name}
                        </Link>
                      ) : (
                        <span className="font-heading text-sm font-extrabold leading-tight">{p.name}</span>
                      )}
                      {partial && (
                        <span
                          title={`Jogou apenas ${partial.played} de ${partial.total} pools — classificação parcial.`}
                          className="inline-flex items-center text-muted-foreground/70"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </td>
                  {isCustom ? (
                    <td className="px-3 py-2.5 text-right font-mono text-sm font-bold tabular-nums text-primary">
                      {p.points != null ? p.points.toLocaleString("pt-BR") : "—"}
                    </td>
                  ) : isAvg ? (
                    <td className="px-3 py-2.5 text-right font-mono text-sm font-bold tabular-nums text-primary">
                      {p.avg != null ? p.avg.toLocaleString("pt-BR") : "—"}
                    </td>
                  ) : (
                    <>
                      <td className="px-3 py-2.5 text-right font-mono text-sm font-bold tabular-nums text-primary">
                        {p.score != null ? p.score.toLocaleString("pt-BR") : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-muted-foreground">
                        {p.avg != null ? p.avg.toLocaleString("pt-BR") : "—"}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
            {players.length === 0 && (
              <tr>
                <td colSpan={isCustom || isAvg ? 3 : 4} className="p-8 text-center text-muted-foreground">
                  Sem dados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}