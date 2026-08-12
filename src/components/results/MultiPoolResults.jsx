import { useState } from "react";
import ScoreLeaderboard from "@/components/results/ScoreLeaderboard";

export default function MultiPoolResults({ data }) {
  const pools = data?.pools || [];
  const [active, setActive] = useState("all");

  const options = [
    { key: "all", label: "Todas as pools" },
    ...pools.map((p, i) => ({ key: String(i), label: p.label || `Pool ${i + 1}` })),
  ];

  const shown =
    active === "all"
      ? data?.players || []
      : pools[Number(active)]?.players || [];

  if (!pools.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        Sem dados.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {options.map((o) => (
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
      <ScoreLeaderboard data={{ kind: "score", players: shown }} />
    </div>
  );
}