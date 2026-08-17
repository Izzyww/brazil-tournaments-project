import { fmtNum, fmtPct } from "@/lib/playerFormat";

function rows(s) {
  return [
    { label: "Pontuação Ranqueada", value: fmtNum(s.ranked_score) },
    { label: "Precisão", value: fmtPct(s.hit_accuracy) },
    { label: "Vezes Jogadas", value: fmtNum(s.play_count) },
    { label: "Pontuação Total", value: fmtNum(s.total_score) },
    { label: "Acertos Totais", value: fmtNum(s.total_hits) },
    { label: "Acertos por jogadas", value: fmtNum(Math.round(s.total_hits / Math.max(1, s.play_count))) },
    { label: "Combo Máximo", value: fmtNum(s.maximum_combo) },
    { label: "Replays Assistidos por Outros", value: fmtNum(s.replays_watched_by_others) },
  ];
}

// The dense vertical stats list that sits on the right of the osu! profile.
export default function PlayerStatsTable({ user }) {
  const s = user.statistics || {};
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card/40">
      <table className="w-full border-collapse text-sm">
        <tbody>
          {rows(s).map((r, i) => (
            <tr key={r.label} className={i > 0 ? "border-t border-border/50" : ""}>
              <td className="px-4 py-2.5 text-muted-foreground">{r.label}</td>
              <td className="px-4 py-2.5 text-right font-mono font-semibold">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}