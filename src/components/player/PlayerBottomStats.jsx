import { Award, Zap, Clock } from "lucide-react";
import { fmtNum, fmtPlaytime } from "@/lib/playerFormat";

function Mini({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-border bg-card/40 p-3">
      <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="mt-1 font-mono text-lg font-bold">{value}</div>
    </div>
  );
}

const GRADE_COLOR = { SS: "text-amber-400", S: "text-orange-400", A: "text-emerald-500" };

// Bottom stats row: medals, PP, playtime and ranking grades (silver variants
// folded into their gold counterpart to keep the row compact).
export default function PlayerBottomStats({ user }) {
  const s = user.statistics || {};
  const g = s.grade_counts || {};
  const grades = [
    { k: "SS", n: (g.ss || 0) + (g.ssh || 0) },
    { k: "S", n: (g.s || 0) + (g.sh || 0) },
    { k: "A", n: g.a || 0 },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Mini icon={Award} label="Medalhas" value={fmtNum(user.medal_count)} />
      <Mini icon={Zap} label="PP" value={fmtNum(s.pp)} />
      <Mini icon={Clock} label="Tempo jogado" value={fmtPlaytime(s.playtime)} />
      <div className="rounded-xl border border-border bg-card/40 p-3">
        <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Notas</div>
        <div className="mt-1.5 flex items-center justify-between">
          {grades.map((gr) => (
            <span key={gr.k} className="flex items-baseline gap-1">
              <span className={"font-mono text-sm font-bold " + GRADE_COLOR[gr.k]}>{gr.k}</span>
              <span className="text-sm font-medium">{gr.n}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}