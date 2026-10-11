import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Trophy, ListOrdered, Map as MapIcon } from "lucide-react";
import { SKILLSET_SHORT } from "@/lib/poolConstants";
import { avatarUrl } from "@/lib/tryouts2025";
import { Image } from "@/components/ui/image";
import CustomMapView from "./CustomMapView";

const MEDALS = ["text-yellow-400", "text-slate-300", "text-amber-500"];

// Renders a published "custom"-kind husk: overall ranking (with avatars) and
// a per-map view with banners, map averages and each player's actual score.
export default function CustomResults({ data }) {
  const [tab, setTab] = useState("overall");

  const players = data?.players || [];
  const skillsets = data?.skillsets || [];

  const bySkillset = useMemo(() => {
    const out = {};
    for (const s of skillsets) {
      out[s] = [...players]
        .map((p) => ({ userId: p.userId, username: p.username, value: p.skillsets?.[s] || 0 }))
        .sort((a, b) => b.value - a.value);
    }
    return out;
  }, [players, skillsets]);

  // Players who submitted scores in fewer pools than the husk covers —
  // grayed out in the overall ranking.
  const partialPlayers = useMemo(() => {
    const calc = data?.calculation;
    const pools = calc?.pools || [];
    if (pools.length < 2) return {};
    const mapPool = new Map((calc?.maps || []).map((m) => [m.id, m.mappool_id]));
    const played = {};
    for (const s of calc?.scores || []) {
      const pid = mapPool.get(s.mapId);
      if (!pid) continue;
      (played[String(s.userId)] = played[String(s.userId)] || new Set()).add(pid);
    }
    const out = {};
    for (const p of players) {
      const set = played[String(p.userId)];
      if (set && set.size < pools.length) out[String(p.userId)] = true;
    }
    return out;
  }, [data, players]);

  // Sequential rank numbers for complete players only; partial players keep
  // their sorted position but carry no rank number.
  const ranks = useMemo(() => {
    const out = [];
    let r = 0;
    for (const p of players) {
      if (partialPlayers[String(p.userId)]) out.push(null);
      else out.push(++r);
    }
    return out;
  }, [players, partialPlayers]);

  const genDate = data?.generated_at
    ? new Date(data.generated_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : null;

  const TABS = [
    { id: "overall", label: "Classificação", icon: ListOrdered },
    { id: "maps", label: "Por Mapa", icon: MapIcon },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-heading text-xl font-extrabold tracking-tight">Classificação — Tryouts</h2>
        {data?.pool_name && <span className="text-xs text-muted-foreground">{data.pool_name}</span>}
        {genDate && <span className="text-xs text-muted-foreground">· atualizado {genDate}</span>}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card/60 p-1.5 backdrop-blur">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
              tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === "maps" ? (
        <CustomMapView data={data} />
      ) : (
        <>
          {/* Overall ranking */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card/40 backdrop-blur">
            <div className="flex items-center gap-2 border-b border-border bg-secondary/40 px-4 py-2.5">
              <Trophy className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold">Classificação Geral</span>
              <span className="text-xs text-muted-foreground">{players.length} jogadores</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-secondary/30 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-center">#</th>
                    <th className="px-3 py-2">Jogador</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    {skillsets.map((s) => (
                      <th key={s} className="hidden px-3 py-2 text-right md:table-cell" title={s}>
                        {SKILLSET_SHORT[s] || s}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {players.map((p, i) => (
                    <tr
                      key={p.userId}
                      title={partialPlayers[String(p.userId)] ? "Jogou apenas um pool" : undefined}
                      className={`border-t border-border/60 transition-colors hover:bg-secondary/20 ${i === 0 ? "bg-primary/5" : ""} ${partialPlayers[String(p.userId)] ? "opacity-40" : ""}`}
                    >
                      <td className={`px-3 py-2 text-center font-mono text-xs font-bold ${ranks[i] ? MEDALS[ranks[i] - 1] || "text-muted-foreground" : "text-muted-foreground"}`}>{ranks[i] ?? "—"}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-border">
                            {p.userId ? (
                              <Image src={avatarUrl(p.userId)} alt={p.username} className="h-full w-full" fittingType="fill" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-secondary text-[11px] font-bold text-muted-foreground">
                                {p.username?.charAt(0)?.toUpperCase() || "?"}
                              </div>
                            )}
                          </div>
                          {p.userId ? (
                            <Link to={`/player/${p.userId}`} className="font-heading text-sm font-extrabold hover:text-primary">
                              {p.username}
                            </Link>
                          ) : (
                            <span className="font-heading text-sm font-extrabold">{p.username}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-primary">{p.total.toFixed(3)}</td>
                      {skillsets.map((s) => (
                        <td key={s} className="hidden px-3 py-2 text-right font-mono text-xs tabular-nums text-muted-foreground md:table-cell">
                          {(p.skillsets?.[s] || 0).toFixed(2)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Per-skillset rankings */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {skillsets.map((s) => {
              const list = (bySkillset[s] || []).slice(0, 8);
              const max = list[0]?.value || 1;
              return (
                <div key={s} className="rounded-xl border border-border bg-background p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">{SKILLSET_SHORT[s] || s}</span>
                    <span className="text-sm font-semibold">{s}</span>
                  </div>
                  <div className="space-y-1">
                    {list.map((row, i) => (
                      <div key={row.username} className="flex items-center gap-2 text-xs">
                        <span className="w-4 font-mono text-muted-foreground">{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate">{row.username}</span>
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${(row.value / max) * 100}%` }} />
                        </div>
                        <span className="w-12 text-right font-mono text-muted-foreground">{row.value.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}