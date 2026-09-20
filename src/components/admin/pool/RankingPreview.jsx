import { Trophy } from "lucide-react";
import { SKILLSET_SHORT } from "@/lib/poolConstants";
import HuskTransferControls from "@/components/admin/pool/HuskTransferControls";

// Ranking preview + publish controls. Shows overall ranking and per-skillset
// breakdown; lets the admin publish into a TryoutYear husk (existing or new year).
export default function RankingPreview({ ranking, poolName, husks, canPublish = true, onPublish, publishing, published }) {
  const players = ranking?.players || [];
  const skillsets = ranking?.skillsets || [];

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

      <HuskTransferControls {...{ ranking, poolName, husks, canPublish, onPublish, publishing, published }} />
    </div>
  );
}