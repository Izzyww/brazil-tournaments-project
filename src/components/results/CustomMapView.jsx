import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import { base44 } from "@/api/base44Client";
import { avatarUrl } from "@/lib/tryouts2025";
import { SKILLSET_SHORT } from "@/lib/poolConstants";
import { MOD_COLORS } from "@/lib/modColors";
import { Music, Users, Loader2 } from "lucide-react";

const RANK_TONE = ["text-yellow-400", "text-slate-300", "text-amber-500"];

// Per-map results for "custom"-kind husks: banner cards (cover art from the
// pool maps), the map average and the actual score each player submitted,
// ranked with the impact that fed the overall classification.
export default function CustomMapView({ data }) {
  const maps = data?.maps || [];
  const players = data?.players || [];
  const rawScores = data?.calculation?.scores || [];
  const poolKey = (data?.calculation?.pools || []).map((p) => p.id).join(",");

  const [poolMaps, setPoolMaps] = useState(null);
  useEffect(() => {
    if (!poolKey) return;
    let alive = true;
    const ids = poolKey.split(",");
    Promise.all(ids.map((id) => base44.entities.PoolMap.filter({ mappool_id: id }).catch(() => [])))
      .then((all) => { if (alive) setPoolMaps(all.flat()); });
    return () => { alive = false; };
  }, [poolKey]);

  const infoByBeatmap = useMemo(() => {
    const out = {};
    for (const pm of poolMaps || []) out[String(pm.beatmap_id)] = pm;
    return out;
  }, [poolMaps]);

  const playerById = useMemo(() => {
    const out = {};
    for (const p of players) out[String(p.userId)] = p;
    return out;
  }, [players]);

  const byMap = useMemo(() => {
    const out = {};
    for (const s of rawScores) {
      (out[s.mapId] = out[s.mapId] || []).push(s);
    }
    for (const k of Object.keys(out)) out[k].sort((a, b) => b.score - a.score);
    return out;
  }, [rawScores]);

  const groups = useMemo(() => {
    const out = {};
    for (const m of maps) (out[m.skillset || "OUTROS"] = out[m.skillset || "OUTROS"] || []).push(m);
    return out;
  }, [maps]);

  if (!rawScores.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        Este husk não tem as pontuações brutas por mapa (importado antes do novo formato). Recalcule no admin para liberar esta visão.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {Object.entries(groups).map(([skillset, ms]) => (
        <div key={skillset}>
          <div className="mb-3 flex items-center gap-2">
            <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
              {SKILLSET_SHORT[skillset] || skillset}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">{skillset}</span>
          </div>
          <div className="space-y-4">
            {ms.map((m) => {
              const info = infoByBeatmap[String(m.beatmap_id)];
              const rows = byMap[m.id] || [];
              const mod = (m.mod || "NM").toUpperCase();
              return (
                <div key={m.id} className="overflow-hidden rounded-2xl border border-border bg-card/60 backdrop-blur">
                  {/* Banner */}
                  <div className="relative h-28 sm:h-36">
                    {info?.cover?.list || info?.cover?.card ? (
                      <Image
                        src={info.cover.list || info.cover.card}
                        alt={m.title || ""}
                        className="h-full w-full"
                        fittingType="fill"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-secondary to-background">
                        <Music className="h-8 w-8 text-muted-foreground/40" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
                    <div className="absolute bottom-2 left-3 right-3 flex flex-wrap items-end justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${MOD_COLORS[mod] || MOD_COLORS.NM}`}>{mod}</span>
                          <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-secondary-foreground">{m.slot}</span>
                          {m.skillset && m.skillset !== skillset && (
                            <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">{SKILLSET_SHORT[m.skillset] || m.skillset}</span>
                          )}
                        </div>
                        <div className="mt-1 truncate font-heading text-sm font-extrabold sm:text-base">
                          {m.artist ? `${m.artist} - ${m.title}` : m.title || `#${m.beatmap_id}`}
                          {m.version && <span className="font-body text-xs font-medium text-muted-foreground"> [{m.version}]</span>}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Média do mapa</div>
                        <div className="font-mono text-lg font-bold text-primary tabular-nums sm:text-xl">
                          {m.mean != null ? Math.round(m.mean).toLocaleString("pt-BR") : "—"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Meta + leaderboard */}
                  <div className="flex flex-wrap items-center gap-3 border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {rows.length || m.n || 0} jogadores</span>
                    {(info?.modded_sr || info?.base_sr) != null && (
                      <span>★ {(info.modded_sr || info.base_sr).toFixed(2)}</span>
                    )}
                  </div>
                  {rows.length === 0 ? (
                    <div className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">Sem pontuações.</div>
                  ) : (
                    <div className="divide-y divide-border/60 border-t border-border">
                      {rows.map((r, i) => {
                        const player = playerById[String(r.userId)];
                        const impact = player?.perMap?.[m.id];
                        return (
                          <div key={`${r.userId}-${r.id ?? i}`} className={`flex items-center gap-3 px-3 py-2 ${i === 0 ? "bg-primary/5" : ""}`}>
                            <span className={`w-6 text-center font-mono text-xs font-bold ${RANK_TONE[i] || "text-muted-foreground"}`}>{i + 1}</span>
                            <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-border">
                              {r.userId ? (
                                <Image src={avatarUrl(r.userId)} alt={r.username} className="h-full w-full" fittingType="fill" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-secondary text-[10px] font-bold text-muted-foreground">?</div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              {r.userId ? (
                                <Link to={`/player/${r.userId}`} className="truncate text-sm font-semibold hover:text-primary">
                                  {r.username || r.userId}
                                </Link>
                              ) : (
                                <span className="truncate text-sm font-semibold">{r.username || r.userId}</span>
                              )}
                            </div>
                            {impact != null && (
                              <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground" title="Impacto na classificação">
                                {Number(impact).toFixed(2)}
                              </span>
                            )}
                            <span className="w-24 text-right font-mono text-sm font-bold tabular-nums text-primary">
                              {Number(r.score).toLocaleString("pt-BR")}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {poolMaps === null && poolKey && (
        <div className="flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
      )}
    </div>
  );
}