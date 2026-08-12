import { BarChart, Bar, XAxis, YAxis, Cell, ResponsiveContainer, Tooltip } from "recharts";

// Horizontal bar chart of impact-per-player for a single map.
// Data comes from the published ranking's perMap impacts (no raw scores needed).
const COLORS = ["#F2C94C", "#00F5A0", "#5B9DFF", "#FF8A5C", "#B984FF"];

export default function MapDistribution({ map, players }) {
  const rows = players
    .filter((p) => p.perMap && p.perMap[map.id] !== undefined)
    .map((p) => ({ username: p.username, impact: Number(p.perMap[map.id]) || 0 }))
    .sort((a, b) => b.impact - a.impact);

  if (!rows.length) return null;

  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <div className="mb-1 flex items-center gap-2">
        <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-secondary-foreground">
          {map.slot}
        </span>
        <span className="text-xs text-muted-foreground">
          {map.skillset} · n={map.n} · μ={map.mean?.toFixed(0)} · σ={map.stdev?.toFixed(0)}
        </span>
      </div>
      <div className="h-[max(140px,calc(var(--rows)*26px))]" style={{ "--rows": rows.length }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
            <XAxis type="number" domain={[0, 1]} hide />
            <YAxis
              type="category"
              dataKey="username"
              width={110}
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "hsl(var(--muted))" }}
              contentStyle={{
                background: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 8,
                fontSize: 12,
              }}
              formatter={(v) => [v.toFixed(3), "impact"]}
            />
            <Bar dataKey="impact" radius={[0, 4, 4, 0]}>
              {rows.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.85} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}