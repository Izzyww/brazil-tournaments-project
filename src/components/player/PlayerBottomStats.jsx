import { Zap, Clock, Award } from "lucide-react";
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

// Bottom stats row. The osu! "Medalhas" cell is repurposed as the site's Dan
// badges: chips for each cleared skillset and a highlighted "Dan N Clear" chip
// for fully completed Dans. The grades (Notas) cell was removed.
export default function PlayerBottomStats({ user, badges = [] }) {
  const s = user.statistics || {};
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-border bg-card/40 p-3">
        <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          <Award className="h-3.5 w-3.5" />
          Insígnias
        </div>
        {badges.length === 0 ? (
          <p className="mt-1.5 text-xs text-muted-foreground/60">Nenhuma insígnia ainda.</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {badges.map((b, i) => (
              <span
                key={i}
                className={
                  "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold " +
                  (b.type === "dan"
                    ? "border-accent/50 bg-accent/10 text-accent"
                    : "border-primary/40 bg-primary/10 text-primary")
                }
              >
                {b.label}
              </span>
            ))}
          </div>
        )}
      </div>
      <Mini icon={Zap} label="PP" value={fmtNum(s.pp)} />
      <Mini icon={Clock} label="Tempo jogado" value={fmtPlaytime(s.playtime)} />
    </div>
  );
}