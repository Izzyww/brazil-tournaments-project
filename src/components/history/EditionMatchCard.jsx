import { ExternalLink } from "lucide-react";

// ISO-2 code → flagcdn SVG. Emoji flags don't render on Windows (they show as
// the two-letter code), so we use image flags for reliable display everywhere.
const flagUrl = (code) => {
  const c = (code || "").toLowerCase();
  return /^[a-z]{2}$/.test(c) ? `https://flagcdn.com/${c}.svg` : null;
};

function Flag({ code, className }) {
  const url = flagUrl(code);
  if (!url) return <span className="text-lg leading-none">🏳️</span>;
  return (
    <img
      src={url}
      alt={code || ""}
      loading="lazy"
      className={"rounded-[2px] object-cover " + className}
    />
  );
}

export default function EditionMatchCard({ match: m }) {
  const br = m.score_br ?? 0;
  const opp = m.score_opp ?? 0;
  const brWin = br > opp;
  const mpUrl = m.mp_id ? `https://osu.ppy.sh/community/matches/${m.mp_id}` : null;

  const inner = (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <div className="flex items-center gap-2.5">
        <Flag code="BR" className="h-5 w-7" />
        <span className={"font-heading text-lg font-extrabold tabular-nums " + (brWin ? "text-primary" : "")}>{br}</span>
        <span className="text-xs text-muted-foreground">×</span>
        <span className={"font-heading text-lg font-extrabold tabular-nums " + (!brWin && br !== opp ? "text-destructive" : "")}>{opp}</span>
        <Flag code={m.opponent_code} className="h-5 w-7" />
      </div>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className="max-w-[140px] truncate">{m.opponent_name}</span>
        {mpUrl && <ExternalLink className="h-3.5 w-3.5 shrink-0" />}
      </div>
    </div>
  );

  const cls =
    "flex items-center justify-center rounded-2xl border border-border bg-card/60 p-3.5 backdrop-blur " +
    (mpUrl ? "transition-colors hover:border-primary/50" : "");

  return mpUrl ? (
    <a href={mpUrl} target="_blank" rel="noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}