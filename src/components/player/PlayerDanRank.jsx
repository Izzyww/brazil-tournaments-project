import { useState } from "react";
import { Loader2, Trophy } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Link } from "react-router-dom";
import { formatAcc } from "@/lib/danFormat";

// Profile Dans-tab header: the player's global cross-Dan rank (exponential
// breadth + quality), plus a dropdown to browse each skillset-pool's
// acc-weighted leaderboard. "—" until the player has completed a Dan.
export default function PlayerDanRank({ osuUserId, danRank }) {
  const { rank, total, score, breadth, pools, mods, loading } = danRank;
  const [sel, setSel] = useState(null);
  const [view, setView] = useState("skillset");
  const [modSel, setModSel] = useState(null);
  const activeId = sel || pools[0]?.pool?.id;
  const activePool = pools.find((p) => p.pool.id === activeId);
  const modId = modSel || mods[0]?.mod;
  const activeMod = mods.find((m) => m.mod === modId);

  if (loading)
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-6 rounded-xl border border-border bg-card/40 p-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
            <Trophy className="h-3.5 w-3.5" /> Dan Rank
          </div>
          <div className="font-heading text-3xl font-extrabold tracking-tight">
            {rank ? `#${rank}` : "—"}
          </div>
          {rank ? (
            <div className="text-xs text-muted-foreground">
              de {total} jogadores · {breadth} skillset{breadth === 1 ? "" : "s"} completo{breadth === 1 ? "" : "s"}
            </div>
          ) : (
            <div className="text-xs text-muted-foreground">Complete um Dan para entrar no ranking</div>
          )}
        </div>
        {rank ? (
          <div className="ml-auto text-right">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Pontos cross-Dan</div>
            <div className="font-mono text-lg font-semibold">{score.toFixed(2)}</div>
          </div>
        ) : null}
      </div>

      {pools.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Nenhum Dan publicado ainda.
        </div>
      ) : (
        <>
          <div className="inline-flex rounded-lg border border-border p-0.5">
            <button
              type="button"
              onClick={() => setView("skillset")}
              className={"rounded-md px-3 py-1.5 text-sm font-medium transition-colors " + (view === "skillset" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              Skillsets
            </button>
            <button
              type="button"
              onClick={() => setView("mod")}
              className={"rounded-md px-3 py-1.5 text-sm font-medium transition-colors " + (view === "mod" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              Mods
            </button>
          </div>

          {view === "skillset" ? (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-wide text-muted-foreground">Leaderboard por skillset</label>
                <select
                  value={activeId || ""}
                  onChange={(e) => setSel(e.target.value)}
                  className="w-full max-w-sm rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring/50"
                >
                  {pools.map((p) => (
                    <option key={p.pool.id} value={p.pool.id}>
                      {p.dan?.name || `Dan #${p.dan?.number}`} — {p.pool.dan_skillset || p.pool.name}
                    </option>
                  ))}
                </select>
              </div>

              {activePool && (() => {
                const myRow = activePool.rows.find((r) => String(r.osu_user_id) === String(osuUserId));
                return (
                  <div className="text-sm leading-relaxed">
                    {myRow ? (
                      <span>
                        Sua posição: <span className="font-mono font-bold">#{myRow.rank}</span>{" "}
                        <span className="text-muted-foreground">de {activePool.rows.length}</span> ·{" "}
                        <span className="font-mono">{myRow.points.toFixed(2)}/{myRow.maxPoints}</span> · {formatAcc(myRow.avgAcc)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Você ainda não completou este skillset.</span>
                    )}
                  </div>
                );
              })()}

              {activePool && activePool.rows.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full min-w-[480px] border-collapse text-xs">
                    <thead className="bg-secondary/40 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">Jogador</th>
                        <th className="px-3 py-2 text-right">Pontos</th>
                        <th className="px-3 py-2 text-center">Acc média</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activePool.rows.map((r) => {
                        const me = String(r.osu_user_id) === String(osuUserId);
                        return (
                          <tr key={r.osu_user_id} className={"border-t border-border/50 " + (me ? "bg-primary/10" : "")}>
                            <td className="px-3 py-2 font-mono font-semibold">{r.rank}</td>
                            <td className="px-3 py-2">
                              <Link to={`/player/${r.osu_user_id}`} className="flex items-center gap-2 hover:underline">
                                {r.avatar_url && <Image src={r.avatar_url} alt={r.username} className="h-6 w-6 rounded-full" fittingType="fill" />}
                                <span className="font-medium">{r.username}</span>
                                {me && <span className="text-[10px] font-semibold text-primary">(você)</span>}
                              </Link>
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-semibold">{r.points.toFixed(2)}<span className="text-muted-foreground">/{r.maxPoints}</span></td>
                            <td className="px-3 py-2 text-center font-mono">{formatAcc(r.avgAcc)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  Ninguém completou este skillset ainda.
                </div>
              )}
            </>
          ) : mods.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Nenhum mod publicado ainda.
            </div>
          ) : (
            <>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium uppercase tracking-wide text-muted-foreground">Leaderboard por mod</label>
                  <select
                    value={modId || ""}
                    onChange={(e) => setModSel(e.target.value)}
                    className="w-full max-w-[220px] rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring/50"
                  >
                    {mods.map((m) => (
                      <option key={m.mod} value={m.mod}>{m.mod} · {m.totalMaps} mapa{m.totalMaps === 1 ? "" : "s"}</option>
                    ))}
                  </select>
                </div>
                {(() => {
                  const playedMods = mods.filter((m) => m.rows.some((r) => String(r.osu_user_id) === String(osuUserId)));
                  if (!playedMods.length) return null;
                  const best = playedMods.reduce((b, m) => {
                    const rk = m.rows.find((r) => String(r.osu_user_id) === String(osuUserId))?.rank ?? Infinity;
                    return rk < b.rank ? { mod: m.mod, rank: rk } : b;
                  }, { mod: null, rank: Infinity });
                  return (
                    <div className="text-xs leading-relaxed text-muted-foreground">
                      Melhor mod: <span className="font-mono font-bold text-foreground">{best.mod}</span> ·{" "}
                      <span className="font-mono text-foreground">#{best.rank}</span>
                    </div>
                  );
                })()}
              </div>

              {activeMod && (() => {
                const myRow = activeMod.rows.find((r) => String(r.osu_user_id) === String(osuUserId));
                return (
                  <div className="text-sm">
                    {myRow ? (
                      <span>
                        Sua posição: <span className="font-mono font-bold">#{myRow.rank}</span>{" "}
                        <span className="text-muted-foreground">de {activeMod.rows.length}</span> ·{" "}
                        <span className="font-mono">{myRow.points.toFixed(2)}</span> · {myRow.played}/{myRow.totalMaps} mapas · {formatAcc(myRow.avgAcc)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Você ainda não jogou mapas deste mod.</span>
                    )}
                  </div>
                );
              })()}

              {activeMod && activeMod.rows.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full min-w-[520px] border-collapse text-xs">
                    <thead className="bg-secondary/40 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">Jogador</th>
                        <th className="px-3 py-2 text-right">Pontos</th>
                        <th className="px-3 py-2 text-center">Mapas</th>
                        <th className="px-3 py-2 text-center">Acc média</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeMod.rows.map((r) => {
                        const me = String(r.osu_user_id) === String(osuUserId);
                        return (
                          <tr key={r.osu_user_id} className={"border-t border-border/50 " + (me ? "bg-primary/10" : "")}>
                            <td className="px-3 py-2 font-mono font-semibold">{r.rank}</td>
                            <td className="px-3 py-2">
                              <Link to={`/player/${r.osu_user_id}`} className="flex items-center gap-2 hover:underline">
                                {r.avatar_url && <Image src={r.avatar_url} alt={r.username} className="h-6 w-6 rounded-full" fittingType="fill" />}
                                <span className="font-medium">{r.username}</span>
                                {me && <span className="text-[10px] font-semibold text-primary">(você)</span>}
                              </Link>
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-semibold">{r.points.toFixed(2)}</td>
                            <td className="px-3 py-2 text-center font-mono">{r.played}/{r.totalMaps}</td>
                            <td className="px-3 py-2 text-center font-mono">{formatAcc(r.avgAcc)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  Sem submissões para este mod ainda.
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}