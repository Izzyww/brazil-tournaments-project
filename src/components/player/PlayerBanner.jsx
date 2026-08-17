import { Image } from "@/components/ui/image";
import { ExternalLink } from "lucide-react";
import { flagEmoji } from "@/lib/playerFormat";

// Hero banner: osu! cover image (or a themed gradient fallback) with the
// avatar offset down to overlap the content, username, country flag and
// the user's title. An external link points to the real osu! profile.
export default function PlayerBanner({ user }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="relative h-36 sm:h-44">
        {user.cover_url ? (
          <Image src={user.cover_url} alt="" className="absolute inset-0 h-full w-full" fittingType="fill" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/25 via-accent/15 to-secondary" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background/85 via-background/20 to-transparent" />
        <a
          href={`https://osu.ppy.sh/users/${user.id}`}
          target="_blank"
          rel="noreferrer"
          className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-white/20 bg-black/30 px-2 py-1 text-[11px] font-medium text-white backdrop-blur hover:bg-black/50"
        >
          osu! <ExternalLink className="h-3 w-3" />
        </a>
      </div>
      <div className="relative px-4 pb-4 sm:px-6">
        <div className="-mt-12 flex items-end gap-4 sm:-mt-14">
          {user.avatar_url && (
            <Image
              src={user.avatar_url}
              alt={user.username}
              className="h-24 w-24 shrink-0 rounded-full border-4 border-background sm:h-28 sm:w-28"
              fittingType="fill"
            />
          )}
          <div className="min-w-0 pb-1">
            <div className="flex items-center gap-2">
              <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">{user.username}</h1>
              <span className="text-xl" title={user.country_name || user.country_code}>
                {flagEmoji(user.country_code)}
              </span>
            </div>
            {user.title && (
              <a
                href={user.title_url || `https://osu.ppy.sh/users/${user.id}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-muted-foreground hover:underline"
              >
                {user.title}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}