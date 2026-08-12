import { ExternalLink } from "lucide-react";

const flagEmoji = (code) => {
  if (!code || !/^[a-z]{2}$/i.test(code)) return "🏳️";
  return code.toUpperCase().replace(/./g, (c) => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65));
};

export default function EditionMatchCard({ match: m }) {
  const br = m.score_br ?? 0;
  const opp = m.score_opp ?? 0;
  const brWin = br > opp;
  const mpUrl = m.mp_id ? `https://osu.ppy.sh/community/matches/${m.mp_id}` : null;

  const inner = (
    <>
      <span className="text-2xl leading-none">🇧🇷</span>
      <span className={"font-heading text-lg font-extrabold tabular-nums " + (brWin ? "text-primary" : "")}>{br}</span>
      <span className="text-xs text-muted-foreground">×</span>
      <span className={"font-heading text-lg font-extrabold tabular-nums " + (!brWin && br !== opp ? "text-destructive" : "")}>{opp}</span>
      <span className="text-2xl leading-none">{flagEmoji(m.opponent_code)}</span>
      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{m.opponent_name}</span>
      {mpUrl && <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />}
    </>
  );

  const cls =
    "flex items-center gap-2.5 rounded-2xl border border-border bg-card/60 p-3 backdrop-blur " +
    (mpUrl ? "transition-colors hover:border-primary/50" : "");

  return mpUrl ? (
    <a href={mpUrl} target="_blank" rel="noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}