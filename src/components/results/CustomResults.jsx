import { useState, useMemo } from "react";
import { Trophy, BarChart3, Eye, EyeOff } from "lucide-react";
import { SKILLSETS, SKILLSET_SHORT } from "@/lib/poolConstants";
import MapDistribution from "./MapDistribution";

// Renders a published "custom"-kind husk: overall ranking, per-skillset
// rankings, and per-map impact distribution graphs (toggleable).
export default function CustomResults({ data }) {
  const [showGraphs, setShowGraphs] = useState(true);

  const players = data?.players || [];
  const maps = data?.maps || [];
  const skillsets = data?.skillsets || [];

  const bySkillset = useMemo(() => {
    const out = {};
    for (const s of skillsets) {
      out[s] = [...players]
        .map((p) => ({ username: p.username, value: p.skillsets?.[s] || 0 }))
        .sort((a, b) => b.value - a.value);
    }
    return out;
  }, [players, skillsets]);

  const mapsBySkillset = useMemo(() => {
    const out = {};
    for (const m of maps) {
      const k = m.skillset || "OTHER";
      (out[k] = out[k] || []).push(m);
    }
    return out;
  }, [maps]);

  const genDate = data?.generated_at
    ? new Date(data.generated_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-heading text-xl font-extrabold tracking-tight">Classificação — Tryouts</h2>
        {data?.pool_name && <span className="text-xs text-muted-foreground">{data.pool_name}</span>}
        {genDate && <span className="text-xs text-muted-foreground">· atualizado {genDate}</span>}
        <button
          onClick={() => setShowGraphs((s) => !s)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary"
        >
          {showGraphs ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {showGraphs ? "Ocultar gráficos" : "Mostrar gráficos"}
        </button>
      </div>

      {/* Overall ranking */}
      <div className="overflow-hidden rounded-2xl border border-border">
        <div className="flex items-center gap-2 border-b border-border bg-secondary/40 px-4 py-2.5">
          <Trophy className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">Classificação Geral</span>
          <span className="text-xs text-muted-foreground">{players.length} jogadores</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/30 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2">#</th>
                <th className="px-4 py-2">Jogador</th>
                <th className="px-4 py-2 text-right">Total</th>
                {skillsets.map((s) => (
                  <th key={s} className="hidden px-4 py-2 text-right md:table-cell" title={s}>
                    {SKILLSET_SHORT[s] || s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {players.map((p, i) => (
                <tr key={p.userId} className="border-t border-border/60 hover:bg-secondary/20">
                  <td className="px-4 py-2 font-mono text-xs text-muted-foreground">{i + 1}</td>
                  <td className="px-4 py-2 font-medium">{p.username}</td>
                  <td className="px-4 py-2 text-right font-mono font-semibold">{p.total.toFixed(3)}</td>
                  {skillsets.map((s) => (
                    <td key={s} className="hidden px-4 py-2 text-right font-mono text-xs text-muted-foreground md:table-cell">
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

      {/* Per-map distribution graphs */}
      {showGraphs && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-heading text-sm font-extrabold tracking-tight">Distribuição por mapa</h3>
          </div>
          {Object.keys(mapsBySkillset).length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem dados de mapas.</p>
          ) : (
            <div className="space-y-4">
              {Object.entries(mapsBySkillset).map(([skillset, ms]) => (
                <div key={skillset}>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">{skillset}</div>
                  <div className="grid gap-3 lg:grid-cols-2">
                    {ms.map((m) => (
                      <MapDistribution key={m.id} map={m} players={players} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}