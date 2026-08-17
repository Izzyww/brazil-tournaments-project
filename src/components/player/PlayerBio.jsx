import { Calendar, Gamepad2, MapPin, Link2 } from "lucide-react";
import { fmtJoinDate } from "@/lib/playerFormat";

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

function Meta({ icon: Icon, label, value, href }) {
  const content = (
    <span className={href ? "hover:underline" : ""}>
      {value || "—"}
    </span>
  );
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
        {href ? (
          <a href={href} target="_blank" rel="noreferrer" className="block truncate text-sm hover:underline">
            {content}
          </a>
        ) : (
          <div className="truncate text-sm">{content}</div>
        )}
      </div>
    </div>
  );
}

// Bio metadata: level + progress bar, join date, playstyle, location and the
// user's custom link — the footer/sub-footer block of the osu! profile.
export default function PlayerBio({ user }) {
  const s = user.statistics || {};
  const level = s.level || {};
  const playstyle = (user.playstyle || []).map(cap).join(", ");
  return (
    <div className="rounded-xl border border-border bg-card/40 p-4">
      <div className="flex items-center gap-3">
        <span className="font-mono text-sm font-bold">Nível {level.current ?? "—"}</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
          <div className="h-full bg-primary" style={{ width: `${level.progress ?? 0}%` }} />
        </div>
        <span className="font-mono text-xs text-muted-foreground">{level.progress ?? 0}%</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Meta icon={Calendar} label="Registrado em" value={fmtJoinDate(user.join_date)} />
        <Meta icon={Gamepad2} label="Dispositivos" value={playstyle} />
        <Meta icon={MapPin} label="Local" value={user.location || user.country_name} />
        {user.title_url && <Meta icon={Link2} label="Link" value={user.title} href={user.title_url} />}
      </div>
    </div>
  );
}