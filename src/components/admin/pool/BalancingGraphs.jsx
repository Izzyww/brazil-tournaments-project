import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { resolveModdedAttrs } from "@/lib/poolConstants";

// Right panel of the Master Pool: balancing dashboard built from the assembly.
// BPM + length histograms and a per-skillset count breakdown.
export default function BalancingGraphs({ assembly, config }) {
  const bpmData = useMemo(() => {
    const buckets = [];
    for (let b = 100; b < 300; b += 20) buckets.push({ range: `${b}`, count: 0 });
    for (const m of assembly) {
      const { modded, base } = resolveModdedAttrs(m);
      const bpm = modded?.bpm ?? base.bpm;
      if (bpm == null) continue;
      const idx = Math.min(Math.floor((bpm - 100) / 20), buckets.length - 1);
      if (idx >= 0) buckets[idx].count++;
    }
    return buckets;
  }, [assembly]);

  const lenData = useMemo(() => {
    const buckets = [];
    for (let m = 0.5; m <= 5.5; m += 0.5) buckets.push({ range: m.toFixed(1), count: 0 });
    for (const mp of assembly) {
      const { modded, base } = resolveModdedAttrs(mp);
      const len = modded?.length ?? base.length;
      if (len == null) continue;
      const mins = len / 60;
      const idx = Math.min(Math.floor(mins / 0.5), buckets.length - 1);
      if (idx >= 0) buckets[idx].count++;
    }
    return buckets;
  }, [assembly]);

  const skillsetData = useMemo(
    () =>
      (config.skillsets || []).map((s) => ({
        name: s.id,
        count: assembly.filter((m) => m.skillset === s.id).length,
      })),
    [assembly, config]
  );

  const tick = { fill: "hsl(var(--muted-foreground))", fontSize: 9 };
  const grid = "hsl(var(--border))";

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto">
      <h3 className="font-heading text-sm font-bold tracking-tight">Mappool Balancing</h3>

      <div className="rounded-lg border border-border bg-background p-3">
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Skillsets</div>
        <div className="grid grid-cols-2 gap-1.5">
          {skillsetData.map((s) => (
            <div key={s.name} className="flex items-center justify-between rounded border border-border/60 px-2 py-1">
              <span className="truncate text-[11px] text-muted-foreground" title={s.name}>{s.name}</span>
              <span className="ml-2 rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-primary">{s.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-background p-3">
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          BPM Distribution <span className="text-muted-foreground/60">(contagem)</span>
        </div>
        <div className="h-32 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bpmData} margin={{ top: 4, right: 4, bottom: 2, left: -22 }}>
              <CartesianGrid vertical={false} stroke={grid} strokeDasharray="2 2" />
              <XAxis dataKey="range" tick={tick} tickLine={false} height={14} interval={1} />
              <YAxis tick={tick} tickLine={false} allowDecimals={false} width={22} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }}
                cursor={{ fill: "hsl(var(--muted))" }}
              />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-background p-3">
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Length Distribution <span className="text-muted-foreground/60">(contagem, min)</span>
        </div>
        <div className="h-32 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={lenData} margin={{ top: 4, right: 4, bottom: 2, left: -22 }}>
              <CartesianGrid vertical={false} stroke={grid} strokeDasharray="2 2" />
              <XAxis dataKey="range" tick={tick} tickLine={false} height={14} />
              <YAxis tick={tick} tickLine={false} allowDecimals={false} width={22} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }}
                cursor={{ fill: "hsl(var(--muted))" }}
              />
              <Bar dataKey="count" fill="hsl(var(--accent))" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}