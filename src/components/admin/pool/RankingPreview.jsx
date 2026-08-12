import { useState } from "react";
import { Loader2, Upload, AlertTriangle, Trophy } from "lucide-react";
import { fmtSr, SKILLSET_SHORT } from "@/lib/poolConstants";
import PoolSelect from "@/components/PoolSelect";

// Ranking preview + publish controls. Shows overall ranking and per-skillset
// breakdown; lets the admin publish into a TryoutYear husk (existing or new year).
export default function RankingPreview({ ranking, poolName, husks, canPublish = true, onPublish, publishing, published }) {
  const [target, setTarget] = useState(husks?.[0]?.id || "");
  const [newYear, setNewYear] = useState("");

  const huskOptions = [
    ...(husks.length === 0 ? [{ value: "", label: "Nenhum husk ainda" }] : []),
    ...husks.map((h) => ({ value: h.id, label: String(h.year), hint: h.available ? "já publicado" : "vazio" })),
    { value: "__new", label: "+ Criar novo husk (ano)" },
  ];

  const players = ranking?.players || [];
  const skillsets = ranking?.skillsets || [];

  const doPublish = () => {
    if (target === "__new") {
      if (!newYear) return;
      onPublish({ year: Number(newYear), ranking });
    } else {
      onPublish({ husk_id: target, ranking });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Trophy className="h-4 w-4 text-primary" />
        <h3 className="font-heading text-sm font-extrabold tracking-tight">Ranking ({players.length} jogadores)</h3>
      </div>

      {/* Overall ranking */}
      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2">#</th>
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
              <tr key={p.userId} className="border-t border-border/60">
                <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{i + 1}</td>
                <td className="px-3 py-2 font-medium">{p.username}</td>
                <td className="px-3 py-2 text-right font-mono font-semibold">{p.total.toFixed(3)}</td>
                {skillsets.map((s) => (
                  <td key={s} className="hidden px-3 py-2 text-right font-mono text-xs text-muted-foreground md:table-cell">
                    {(p.skillsets[s] || 0).toFixed(2)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Publish */}
      <div className="rounded-xl border border-border bg-secondary/30 p-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
          Publicar no site
        </div>
        {!canPublish && (
          <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-2.5 text-xs text-amber-700 dark:text-amber-400">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Este pool é de um torneio não-site — os resultados não podem ser publicados no site (ficam só no admin).
          </div>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[220px] flex-1">
            <label className="text-[11px] text-muted-foreground">Husk de destino</label>
            <PoolSelect
              value={target}
              onChange={setTarget}
              options={huskOptions}
              className="mt-0.5 w-full"
            />
          </div>
          {target === "__new" && (
            <div>
              <label className="text-[11px] text-muted-foreground">Ano</label>
              <input
                value={newYear}
                onChange={(e) => setNewYear(e.target.value)}
                placeholder="2026"
                className="mt-0.5 w-24 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
              />
            </div>
          )}
          <button
            onClick={doPublish}
            disabled={publishing || !canPublish || (!target || (target === "__new" && !newYear))}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Publicar
          </button>
        </div>
        {published && (
          <p className="mt-2 inline-flex items-center gap-1 text-xs text-accent">
            <Trophy className="h-3.5 w-3.5" /> Publicado no husk {published}.
          </p>
        )}
        {poolName && <p className="mt-1 text-[11px] text-muted-foreground">Pool: {poolName}</p>}
      </div>
    </div>
  );
}