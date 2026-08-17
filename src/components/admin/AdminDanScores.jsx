import { useEffect, useMemo, useState } from "react";
import { Loader2, Trash2, CheckCircle2, Ban, ClipboardCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";

// Whether a submitted (and enabled) score satisfies a map's completion gate.
function meetsRequirement(rec, map) {
  if (!rec || rec.enabled === false) return false;
  const t = map.requirement_type;
  if (!t || t === "none") return rec.score != null;
  if (t === "fc") return !!rec.fc;
  if (t === "min_score") return (rec.score ?? 0) >= (map.min_score ?? 0);
  if (t === "min_score_acc")
    return (rec.score ?? 0) >= (map.min_score ?? 0) && (rec.accuracy ?? 0) >= (map.min_acc ?? 0);
  return true;
}

// Admin moderation panel for DanScore submissions: audit every submission
// across a Dan's pools, disable suspicious ones (excluded from the public
// leaderboard), delete bad entries, and see who fully completed the Dan.
export default function AdminDanScores({ api }) {
  const [dans, setDans] = useState(null);
  const [danId, setDanId] = useState(null);
  const [pools, setPools] = useState([]);
  const [poolFilter, setPoolFilter] = useState("all");
  const [maps, setMaps] = useState({}); // poolId -> [PoolMap]
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    base44.entities.Dan
      .list("number", 50)
      .then((r) => {
        const arr = Array.isArray(r) ? r : [];
        setDans(arr);
        if (arr[0]) setDanId(arr[0].id);
      })
      .catch(() => setDans([]));
  }, []);

  useEffect(() => {
    if (!danId) {
      setPools([]);
      setScores([]);
      setMaps({});
      return;
    }
    setLoading(true);
    (async () => {
      try {
        const ps = await base44.entities.Mappool.filter({ dan_mode: true, dan_id: danId }, "order", 50);
        const arr = Array.isArray(ps) ? ps : [];
        setPools(arr);
        setPoolFilter("all");
        const mapEntries = await Promise.all(
          arr.map((p) =>
            base44.entities.PoolMap
              .filter({ mappool_id: p.id }, "order", 300)
              .then((r) => [p.id, Array.isArray(r) ? r : []])
              .catch(() => [p.id, []])
          )
        );
        setMaps(Object.fromEntries(mapEntries));
        const scoreArrays = await Promise.all(
          arr.map((p) =>
            base44.entities.DanScore
              .filter({ mappool_id: p.id }, "-score", 1000)
              .then((r) => (Array.isArray(r) ? r : []))
              .catch(() => [])
          )
        );
        setScores(scoreArrays.flat());
      } finally {
        setLoading(false);
      }
    })();
  }, [danId]);

  const poolName = (id) => {
    const p = pools.find((x) => x.id === id);
    return p?.dan_skillset || p?.name || "—";
  };
  const mapLabel = (s) => {
    const m = (maps[s.mappool_id] || []).find((x) => x.id === s.pool_map_id);
    return m ? `${m.slot} · ${[m.artist, m.title].filter(Boolean).join(" - ")}` : s.pool_map_id;
  };

  const completers = useMemo(() => {
    const byUser = new Map();
    for (const s of scores) {
      if (s.enabled === false) continue;
      const key = String(s.osu_user_id);
      if (!byUser.has(key))
        byUser.set(key, { osu_user_id: key, username: s.username, avatar_url: s.avatar_url });
    }
    if (!pools.length) return [];
    const out = [];
    for (const u of byUser.values()) {
      let allDone = true;
      for (const p of pools) {
        const pMaps = maps[p.id] || [];
        const done = pMaps.length > 0 && pMaps.every((m) => {
          const rec = scores.find(
            (s) => s.pool_map_id === m.id && String(s.osu_user_id) === u.osu_user_id && s.enabled !== false
          );
          return meetsRequirement(rec, m);
        });
        if (!done) { allDone = false; break; }
      }
      if (allDone) out.push(u);
    }
    return out;
  }, [scores, pools, maps]);

  const filteredScores = poolFilter === "all" ? scores : scores.filter((s) => s.mappool_id === poolFilter);

  const toggleEnabled = async (s) => {
    const next = !(s.enabled === false);
    setBusyId(s.id);
    try {
      await api("updateDanScore", { id: s.id, data: { enabled: next } });
      setScores((prev) => prev.map((x) => (x.id === s.id ? { ...x, enabled: next } : x)));
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao atualizar.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (s) => {
    if (!confirm(`Excluir a submissão de ${s.username} (${(s.score || 0).toLocaleString("en-US")})?`)) return;
    setBusyId(s.id);
    try {
      await api("deleteDanScore", { id: s.id });
      setScores((prev) => prev.filter((x) => x.id !== s.id));
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao excluir.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-extrabold tracking-tight">Scores dos Dans</h2>
          <p className="text-sm text-muted-foreground">
            Audite submissões, desative scores suspeitos (saem do leaderboard público) e veja quem completou cada Dan.
          </p>
        </div>
        <div>
          <label className="text-[11px] text-muted-foreground">Dan</label>
          <select
            value={danId || ""}
            onChange={(e) => setDanId(e.target.value)}
            className="mt-0.5 w-48 rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {dans === null ? (
              <option>Carregando…</option>
            ) : dans.length === 0 ? (
              <option value="">Nenhum dan</option>
            ) : (
              dans.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name || `Dan #${d.number}`}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : !danId ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          Nenhum dan selecionado.
        </div>
      ) : (
        <>
          {/* Completion summary */}
          <div className="rounded-xl border border-border bg-card/40 p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-accent" />
              <h3 className="font-heading text-sm font-bold tracking-tight">
                Completaram este Dan · {completers.length}
              </h3>
            </div>
            {completers.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Ninguém completou todos os skillsets ainda.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {completers.map((u) => (
                  <a
                    key={u.osu_user_id}
                    href={`https://osu.ppy.sh/users/${u.osu_user_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-xs font-medium hover:bg-secondary"
                  >
                    {u.avatar_url && (
                      <Image src={u.avatar_url} alt={u.username} className="h-5 w-5 rounded-full" fittingType="fill" />
                    )}
                    {u.username}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Pool filter */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPoolFilter("all")}
              className={
                "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors " +
                (poolFilter === "all"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:bg-secondary")
              }
            >
              Todos ({scores.length})
            </button>
            {pools.map((p) => {
              const n = scores.filter((s) => s.mappool_id === p.id).length;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPoolFilter(p.id)}
                  className={
                    "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors " +
                    (poolFilter === p.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:bg-secondary")
                  }
                >
                  {p.dan_skillset || p.name} ({n})
                </button>
              );
            })}
          </div>

          {/* Submissions table */}
          <div className="overflow-hidden rounded-xl border border-border bg-card/40">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/40 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2">Jogador</th>
                    <th className="px-3 py-2">Skillset / Mapa</th>
                    <th className="px-3 py-2 text-right">Score</th>
                    <th className="px-3 py-2 text-right">Acc</th>
                    <th className="px-3 py-2 text-center">FC</th>
                    <th className="px-3 py-2 text-center">Ativo</th>
                    <th className="px-3 py-2 text-center"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredScores.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-10 text-center text-xs text-muted-foreground">
                        Sem submissões {poolFilter === "all" ? "" : "neste skillset"}.
                      </td>
                    </tr>
                  ) : (
                    filteredScores.map((s) => {
                      const disabled = s.enabled === false;
                      return (
                        <tr
                          key={s.id}
                          className={"border-b border-border/50 " + (disabled ? "opacity-50" : "hover:bg-secondary/20")}
                        >
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              {s.avatar_url && (
                                <Image src={s.avatar_url} alt={s.username} className="h-6 w-6 rounded-full" fittingType="fill" />
                              )}
                              <a
                                href={`https://osu.ppy.sh/users/${s.osu_user_id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="font-medium hover:underline"
                              >
                                {s.username || s.osu_user_id}
                              </a>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="text-xs font-semibold text-muted-foreground">{poolName(s.mappool_id)}</div>
                            <div className="max-w-[260px] truncate text-xs" title={mapLabel(s)}>{mapLabel(s)}</div>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">{(s.score || 0).toLocaleString("en-US")}</td>
                          <td className="px-3 py-2.5 text-right font-mono">{s.accuracy != null ? `${s.accuracy}%` : "—"}</td>
                          <td className="px-3 py-2.5 text-center">
                            {s.fc ? <CheckCircle2 className="mx-auto h-4 w-4 text-accent" /> : <span className="text-muted-foreground/40">—</span>}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => toggleEnabled(s)}
                              disabled={busyId === s.id}
                              title={disabled ? "Reativar score" : "Desativar score (sai do leaderboard)"}
                              className={
                                "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold disabled:opacity-50 " +
                                (disabled
                                  ? "border-destructive/50 text-destructive hover:bg-destructive/10"
                                  : "border-accent/50 text-accent hover:bg-accent/10")
                              }
                            >
                              {busyId === s.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : disabled ? (
                                <>
                                  <Ban className="h-3 w-3" /> Off
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-3 w-3" /> On
                                </>
                              )}
                            </button>
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => remove(s)}
                              disabled={busyId === s.id}
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                              aria-label="Excluir"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}