import { useState } from "react";
import ScoreLeaderboard from "@/components/results/ScoreLeaderboard";
import { profileUrl } from "@/lib/tryouts2025";
import { Image } from "@/components/ui/image";

function MapCard({ map }) {
  const players = (map.players || []).slice(0, 50);
  return (
    <div className="rounded-xl border border-border bg-card/60 p-3 backdrop-blur">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{map.label}</span>
      <div className="mt-2 max-h-64 space-y-0.5 overflow-y-auto border-t border-border pt-2">
        {players.map((p) => {
          const url = p.osu_id ? profileUrl(p.osu_id) : null;
          const Tag = url ? "a" : "div";
          const av = p.avatar_url || (p.osu_id ? `https://a.ppy.sh/${p.osu_id}` : null);
          return (
            <div key={p.rank} className="flex items-center gap-2 text-xs">
              <span className="w-6 shrink-0 font-mono font-bold text-muted-foreground">#{p.rank}</span>
              <div className="h-5 w-5 shrink-0 overflow-hidden rounded-full border border-border">
                {av ? (
                  <Image src={av} alt={p.name} className="h-full w-full object-cover" fittingType="fill" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-secondary text-[9px] font-bold text-muted-foreground">
                    {(p.name || "?").charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <Tag
                {...(url ? { href: url, target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex-1 truncate font-medium hover:text-primary"
              >
                {p.name}
              </Tag>
              <span className="font-mono font-semibold tabular-nums">{p.score != null ? p.score.toLocaleString("pt-BR") : "—"}</span>
            </div>
          );
        })}
        {players.length === 0 && <p className="py-2 text-center text-xs text-muted-foreground">sem dados</p>}
      </div>
    </div>
  );
}

export default function MultiPoolResults({ data }) {
  const pools = data?.pools || [];
  const [view, setView] = useState("classificacao");
  const [active, setActive] = useState("all");

  // Detect players who didn't play every pool (e.g. only played the easy OR
  // the hard pool, not both). Built from per-pool roster membership so it
  // works for any number of pools.
  const totalPools = pools.length;
  const membership = {};
  pools.forEach((p, i) => {
    (p.players || []).forEach((pl) => {
      if (!pl.name) return;
      (membership[pl.name] ||= {})[i] = true;
    });
  });
  const partialInfo = {};
  for (const [name, idxs] of Object.entries(membership)) {
    const played = Object.keys(idxs).length;
    if (totalPools >= 2 && played < totalPools) partialInfo[name] = { played, total: totalPools };
  }

  if (!pools.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        Sem dados.
      </div>
    );
  }

  const poolOptions = [
    { key: "all", label: "Todas as pools" },
    ...pools.map((p, i) => ({ key: String(i), label: p.label || `Pool ${i + 1}` })),
  ];

  const shownPlayers =
    active === "all" ? data?.players || [] : pools[Number(active)]?.players || [];
  const shownMaps =
    active === "all" ? pools.flatMap((p) => p.maps || []) : pools[Number(active)]?.maps || [];

  const tabBtn = (key, label) => (
    <button
      key={key}
      type="button"
      onClick={() => setView(key)}
      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
        view === key
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {tabBtn("classificacao", "Classificação")}
        {tabBtn("mapas", "Por Mapa")}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {poolOptions.map((o) => (
          <button
            key={o.key}
            type="button"
            onClick={() => setActive(o.key)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              active === o.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {view === "classificacao" ? (
        <ScoreLeaderboard data={{ kind: "avg", players: shownPlayers }} partialInfo={partialInfo} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shownMaps.map((m, i) => (
            <MapCard key={i} map={m} />
          ))}
        </div>
      )}
    </div>
  );
}