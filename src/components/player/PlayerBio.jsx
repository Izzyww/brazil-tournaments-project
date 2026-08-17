import { Gamepad2, MapPin, Loader2 } from "lucide-react";

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// Bio block: the player's Playstyle (a Mouse/Tablet toggle the owner can edit;
// read-only text for everyone else) and their location. Level and join date
// were removed per the profile redesign.
export default function PlayerBio({ user, playstyle, hasProfile, editable, onPlaystyleChange, saving }) {
  return (
    <div className="rounded-xl border border-border bg-card/40 p-4">
      <div className="flex items-start gap-2">
        <Gamepad2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Playstyle</div>
          {editable ? (
            <div className="mt-1.5 inline-flex overflow-hidden rounded-md border border-border">
              {["mouse", "tablet"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={saving}
                  onClick={() => onPlaystyleChange?.(opt)}
                  className={
                    "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 " +
                    (playstyle === opt
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-muted-foreground hover:bg-secondary")
                  }
                >
                  {saving && playstyle === opt ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                  {cap(opt)}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-sm">{hasProfile ? cap(playstyle) : "—"}</div>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-start gap-2">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Local</div>
          <div className="truncate text-sm">{user.location || user.country_name || "—"}</div>
        </div>
      </div>
    </div>
  );
}