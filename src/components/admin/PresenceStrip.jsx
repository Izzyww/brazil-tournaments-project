import { Image } from "@/components/ui/image";

// Small avatar strip showing other staff members currently in the admin
// console. Hovering a pfp reveals a tooltip with their username and what
// they're viewing right now.
export default function PresenceStrip({ present, loading }) {
  if (loading || !present || present.length === 0) return null;

  return (
    <div className="flex shrink-0 items-center gap-2">
      <span className="hidden text-[11px] font-medium text-muted-foreground sm:inline">na central</span>
      <div className="flex -space-x-2">
        {present.map((p) => (
          <div key={p.osu_user_id} className="group relative">
            <div className="relative h-8 w-8 overflow-hidden rounded-full ring-2 ring-card">
              {p.avatar_url ? (
                <Image src={p.avatar_url} alt={p.username} className="h-full w-full object-cover" fittingType="fill" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-secondary text-xs font-bold text-secondary-foreground">
                  {(p.username || "?").charAt(0)}
                </div>
              )}
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
            </div>
            <div className="pointer-events-none absolute right-0 top-full z-50 mt-1.5 hidden w-max max-w-[240px] rounded-md border border-border bg-popover px-2.5 py-1.5 text-left shadow-md group-hover:block">
              <div className="text-xs font-semibold text-popover-foreground">
                {p.username || "—"}{p.isMe ? " (você)" : ""}
              </div>
              {p.activity && (
                <div className="text-[10px] text-muted-foreground">em {p.activity}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}