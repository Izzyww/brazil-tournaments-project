import { Check, X, Pencil } from "lucide-react";
import { fmtSr } from "@/lib/poolConstants";

// Per-map scores review table. Admin can toggle individual scores on/off and
// edit a score value before running the ranking. Unmatched scores (beatmap not
// in the pool) are shown separately as a warning.
export default function ScoreReview({ rows, unmatched, onToggle, onEdit, unregisteredIds }) {
  const byMap = {};
  for (const r of rows) {
    (byMap[r.poolMapId] = byMap[r.poolMapId] || { slot: r.slot, beatmap_id: r.beatmap_id, title: r.title, items: [] }).items.push(r);
  }
  for (const k of Object.keys(byMap)) byMap[k].items.sort((a, b) => b.score - a.score);

  const poolMapIds = Object.keys(byMap);

  return (
    <div className="space-y-4">
      {unmatched.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
          <div className="font-semibold">{unmatched.length} pontuações não pertencem a nenhum mapa do pool (ignoradas):</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {Array.from(new Set(unmatched.map((u) => u.beatmap_id))).map((bid) => (
              <a
                key={bid}
                href={`https://osu.ppy.sh/beatmaps/${bid}`}
                target="_blank"
                rel="noreferrer"
                className="rounded bg-amber-500/10 px-1.5 py-0.5 font-mono"
              >
                {bid}
              </a>
            ))}
          </div>
        </div>
      )}

      {poolMapIds.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Nenhuma pontuação corresponde aos mapas do pool. Verifique o match ID e o pool selecionado.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {poolMapIds.map((pmId) => {
            const m = byMap[pmId];
            return (
              <div key={pmId} className="rounded-xl border border-border bg-background p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-secondary-foreground">
                    {m.slot}
                  </span>
                  <span className="truncate text-xs text-muted-foreground" title={m.title}>
                    {m.title || `#${m.beatmap_id}`}
                  </span>
                </div>
                <div className="space-y-1">
                  {m.items.map((r) => {
                    const unreg = unregisteredIds.has(String(r.userId));
                    return (
                      <div
                        key={r.id}
                        className={`flex items-center gap-2 rounded-md px-2 py-1 text-xs ${
                          r.enabled ? "bg-secondary/40" : "bg-secondary/10 opacity-50"
                        }`}
                      >
                        <button
                          onClick={() => onToggle(r.id)}
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            r.enabled
                              ? "border-accent bg-accent text-accent-foreground"
                              : "border-border bg-background"
                          }`}
                        >
                          {r.enabled && <Check className="h-3 w-3" />}
                        </button>
                        <span className={`min-w-0 flex-1 truncate ${unreg ? "text-amber-600 dark:text-amber-500 font-semibold" : ""}`} title={unreg ? "Não registrado no site" : ""}>
                          {r.username}
                        </span>
                        <input
                          type="number"
                          value={r.score}
                          onChange={(e) => onEdit(r.id, Number(e.target.value))}
                          className="w-24 rounded border border-input bg-background px-1.5 py-0.5 text-right font-mono text-xs"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}