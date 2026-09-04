import { useState, useEffect } from "react";
import { MAP_CATEGORIES_2025, playerByName, profileUrl, avatarUrl, formatScore } from "@/lib/tryouts2025";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";

// All 2025 maps flattened in category order (AIM1…, STAMINA1…, …).
const ALL_MAPS = MAP_CATEGORIES_2025.flatMap((c) => c.maps.map((m) => ({ ...m, catLabel: c.label })));

function Chip({ map, count, on, onSelect }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(map.key)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onSelect(map.key);
      }}
      title={map.name}
      className={
        "relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-lg border bg-card/60 transition-colors " +
        (on
          ? "border-primary bg-primary/5 ring-2 ring-primary/40"
          : "border-border hover:border-muted-foreground/40")
      }
    >
      <span className="px-1 text-center font-mono text-[11px] font-bold">{map.key}</span>
      <span className="absolute right-1 top-1 rounded bg-secondary px-1 font-mono text-[9px] font-bold text-muted-foreground">
        {count}
      </span>
    </div>
  );
}

export default function MapBreakdown() {
  const [selectedKey, setSelectedKey] = useState(ALL_MAPS[0]?.key ?? null);
  const [boards, setBoards] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    base44.functions
      .invoke("tryouts_2025_maps", {})
      .then((res) => {
        const data = res?.data ?? res;
        if (alive) setBoards(data?.maps || {});
      })
      .catch(() => {
        /* fall back to top-3 */
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const map = ALL_MAPS.find((m) => m.key === selectedKey) || ALL_MAPS[0];
  if (!map) return null;
  const board = boards[map.key];
  const rows = board && board.length ? [...board].sort((a, b) => a.rank - b.rank) : null;

  return (
    <div className="space-y-3">
      {/* Map chip grid — up to 9 per row, no horizontal scrolling */}
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
        {ALL_MAPS.map((m) => (
          <Chip
            key={m.key}
            map={m}
            count={boards[m.key]?.length || m.top.length}
            on={m.key === map.key}
            onSelect={setSelectedKey}
          />
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card/40">
        {/* Selected map header */}
        <div className="flex items-center gap-4 border-b border-border p-4">
          <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-secondary px-1 text-center font-mono text-xs font-bold text-secondary-foreground">
            {map.key}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-secondary-foreground">
                {map.catLabel}
              </span>
              <span className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted-foreground">
                mult {map.mult}
              </span>
            </div>
            <p className="mt-1 line-clamp-1 text-sm font-semibold" title={map.name}>
              {map.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {(rows || map.top).length} submissão(ões)
            </p>
          </div>
        </div>

        {/* Scores */}
        <div className="max-h-[420px] overflow-y-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="sticky top-0 z-10 bg-secondary text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-1.5">#</th>
                <th className="px-2 py-1.5">Jogador</th>
                <th className="px-2 py-1.5 text-right">Score</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-3 py-4 text-center text-xs text-muted-foreground">
                    carregando…
                  </td>
                </tr>
              ) : (
                (rows || map.top.map(([player, score], i) => ({ rank: i + 1, player, score }))).map((e) => {
                  const p = playerByName(e.player);
                  const url = profileUrl(p?.osu_id);
                  const avatar = avatarUrl(p?.osu_id);
                  return (
                    <tr key={`${e.rank}-${e.player}`} className="border-b border-border/40 hover:bg-secondary/20">
                      <td className="px-3 py-1.5 font-mono text-xs font-bold">{e.rank}</td>
                      <td className="px-2 py-1.5">
                        <div className="flex items-center gap-2">
                          {avatar && <Image src={avatar} alt={e.player} className="h-6 w-6 rounded-full" fittingType="fill" />}
                          {url ? (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium hover:underline"
                            >
                              {e.player}
                            </a>
                          ) : (
                            <span className="text-sm font-medium">{e.player}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-xs font-semibold tabular-nums">
                        {e.score != null ? formatScore(e.score) : "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}