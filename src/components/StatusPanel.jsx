import { useEffect, useState, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Users,
  Server,
} from "lucide-react";

// osu! API status panel — status.ppy.sh-style: overall banner, per-component
// indicators, 90-day uptime strip, and live metrics. Reads from the osu_status
// backend function (which debounces real probes to one per minute).
const COMPONENTS = [
  { key: "auth", label: "Autenticação", hint: "Token OAuth (client_credentials)" },
  { key: "users", label: "Perfis de jogador", hint: "GET /users/{id}" },
  { key: "beatmaps", label: "Beatmaps", hint: "GET /beatmaps/{id}" },
];

function overallInfo(status) {
  if (status === "down")
    return { label: "API indisponível", tone: "down", Icon: XCircle };
  if (status === "degraded")
    return { label: "API degradada", tone: "degraded", Icon: AlertTriangle };
  return { label: "API operacional", tone: "ok", Icon: CheckCircle2 };
}

function compInfo(status) {
  if (status === "down") return { label: "Indisponível", tone: "down" };
  if (status === "degraded") return { label: "Degradado", tone: "degraded" };
  return { label: "Operacional", tone: "ok" };
}

const TONE = {
  ok: { text: "text-accent", dot: "bg-accent", ring: "ring-accent/30", chip: "bg-accent/10 text-accent", bar: "bg-accent" },
  degraded: { text: "text-yellow-500", dot: "bg-yellow-500", ring: "ring-yellow-500/30", chip: "bg-yellow-500/10 text-yellow-500", bar: "bg-yellow-500" },
  down: { text: "text-destructive", dot: "bg-destructive", ring: "ring-destructive/30", chip: "bg-destructive/10 text-destructive", bar: "bg-destructive" },
};

function dayTone(day) {
  if (!day || !day.total) return "bg-muted/60";
  if (day.down > 0) return "bg-destructive";
  if (day.degraded > 0) return "bg-yellow-500";
  return "bg-accent";
}

function relative(iso) {
  if (!iso) return "—";
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `há ${s}s`;
  if (s < 3600) return `há ${Math.floor(s / 60)}min`;
  return `há ${Math.floor(s / 3600)}h`;
}

export default function StatusPanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setRefreshing(true);
      const res = await base44.functions.invoke("osu_status", {});
      setData(res?.data ?? null);
    } catch (_) {
      setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  const current = data?.current;
  const daysRaw = data?.days || [];
  const status = current?.status || "operational";
  const info = overallInfo(status);
  const tone = TONE[info.tone];

  // Uptime strip — oldest left, today right, padded to 90.
  const days = [...daysRaw].reverse(); // list is -date (newest first)
  const strip = [...Array.from({ length: 90 - days.length }, () => null), ...days];
  const present = days.filter(Boolean);
  const totalChecks = present.reduce((a, d) => a + (d.total || 0), 0);
  const okChecks = present.reduce((a, d) => a + (d.ok || 0), 0);
  const uptime = totalChecks ? Math.round((okChecks / totalChecks) * 1000) / 10 : 100;

  const today = new Date().toISOString().slice(0, 10);
  const todayDay = present.find((d) => d.date === today);
  const todayTotal = todayDay?.total || 0;
  const todayOk = todayDay?.ok || 0;
  const todayRate = todayTotal ? Math.round((todayOk / todayTotal) * 1000) / 10 : null;
  const avgLat = todayDay?.avg_latency ?? current?.latency_ms ?? null;

  const metrics = [
    { label: "Uptime (90d)", value: `${uptime}%`, Icon: Activity },
    { label: "Requisições hoje", value: todayTotal ? String(todayTotal) : "—", Icon: RefreshCw },
    { label: "Sucesso hoje", value: todayRate != null ? `${todayRate}%` : "—", Icon: CheckCircle2 },
    { label: "Latência média", value: avgLat != null ? `${Math.round(avgLat)}ms` : "—", Icon: Server },
    { label: "Online agora", value: data?.live_users != null ? String(data.live_users) : "—", Icon: Users },
  ];

  return (
    <section id="status" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="overflow-hidden rounded-2xl border border-border bg-card/60 backdrop-blur-md">
        {/* Header / overall banner */}
        <div className={`flex flex-col gap-4 border-b border-border p-6 sm:flex-row sm:items-center sm:justify-between`}>
          <div className="flex items-start gap-4">
            <span className={`mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-2 ${tone.ring} ${tone.chip}`}>
              <info.Icon className={`h-6 w-6 ${tone.text}`} />
            </span>
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                <Activity className="h-3.5 w-3.5" /> Status da API osu!
              </div>
              <h3 className={`mt-1 font-heading text-2xl font-extrabold tracking-tight sm:text-3xl ${tone.text}`}>
                {info.label}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Monitoramento em tempo real · atualizado {refreshing ? "…" : relative(current?.checked_at)}
              </p>
            </div>
          </div>
          <button
            onClick={load}
            disabled={refreshing}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Atualizar
          </button>
        </div>

        {/* Components */}
        <div className="grid gap-px border-b border-border bg-border/40 sm:grid-cols-3">
          {COMPONENTS.map((c) => {
            const comp = current?.components?.[c.key];
            const cs = compInfo(comp?.status || (loading ? "ok" : "down"));
            const ct = TONE[cs.tone];
            const lat = comp?.latency_ms;
            return (
              <div key={c.key} className="bg-card p-5">
                <div className="flex items-center gap-2.5">
                  <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${ct.dot}`}>
                    {cs.tone === "ok" && (
                      <span className={`absolute inset-0 animate-ping rounded-full ${ct.dot} opacity-60`} />
                    )}
                  </span>
                  <span className="text-sm font-semibold">{c.label}</span>
                </div>
                <div className={`mt-2 text-xs font-medium ${ct.text}`}>{cs.label}</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  {c.hint}
                  {lat != null && !loading && ` · ${lat}ms`}
                </div>
              </div>
            );
          })}
        </div>

        {/* Uptime strip */}
        <div className="border-b border-border p-6">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              Histórico · 90 dias
            </div>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-accent" /> ok</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-yellow-500" /> degradado</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-destructive" /> fora</span>
            </div>
          </div>
          <div className="mt-3 flex h-12 items-end gap-[3px]">
            {strip.map((d, i) => (
              <span
                key={i}
                title={d ? `${d.date} · ${d.ok || 0}/${d.total || 0} ok` : "sem dados"}
                className={`h-full flex-1 rounded-[2px] ${dayTone(d)}`}
              />
            ))}
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 gap-px bg-border/40 sm:grid-cols-5">
          {metrics.map((m) => (
            <div key={m.label} className="bg-card p-5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                <m.Icon className="h-3.5 w-3.5" /> {m.label}
              </div>
              <div className="mt-1.5 font-heading text-xl font-extrabold tracking-tight">
                {loading ? <span className="inline-block h-5 w-12 animate-pulse rounded bg-muted" /> : m.value}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex flex-col items-start justify-between gap-2 px-6 py-4 text-[11px] text-muted-foreground sm:flex-row sm:items-center">
          <span>
            Sonda autenticação, perfis e beatmaps a cada 60s via proxy dedicado.
          </span>
          <a
            href="https://status.ppy.sh/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary hover:underline"
          >
            status.ppy.sh →
          </a>
        </div>
      </div>
    </section>
  );
}