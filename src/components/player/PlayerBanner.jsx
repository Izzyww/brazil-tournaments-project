import { Image } from "@/components/ui/image";
import { ExternalLink } from "lucide-react";
import { flagEmoji } from "@/lib/playerFormat";

// Hero banner: osu! cover (or themed gradient fallback) with a reserved
// circular avatar space (placeholder initial when no avatar), the username,
// country flag and the user's title. Renders a skeleton while `user` loads so
// the banner is never empty — the name shows immediately from fallbackName.
export default function PlayerBanner({ user, fallbackName }) {
  const name = user?.username || fallbackName || "Jogador";
  const initial = (name || "?").charAt(0).toUpperCase();
  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-card">
      <div className="relative h-44 sm:h-56">
        {user?.cover_url ? (
          <Image
            src={user.cover_url}
            alt=""
            className="absolute inset-0 h-full w-full scale-110"
            fittingType="fill"
            focalPointX={0.5}
            focalPointY={0.5}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/25 via-accent/15 to-secondary" />
        )}
      </div>
      {/* Fade overlay — spans the banner AND extends down into the card
          section so the dark portion bridges the seam instead of cutting
          off at the image edge. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-t from-background/85 via-background/20 to-transparent sm:h-72" />
      {user?.id && (
        <a
          href={`https://osu.ppy.sh/users/${user.id}`}
          target="_blank"
          rel="noreferrer"
          className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-white/20 bg-black/30 px-2 py-1 text-[11px] font-medium text-white backdrop-blur hover:bg-black/50"
        >
          osu! <ExternalLink className="h-3 w-3" />
        </a>
      )}
      <div className="relative px-4 pb-4 sm:px-6">
        <div className="-mt-12 flex items-end gap-4 sm:-mt-14">
          {/* Reserved avatar space — placeholder initial when no avatar yet */}
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border-4 border-background bg-secondary sm:h-28 sm:w-28">
            {user?.avatar_url ? (
              <Image src={user.avatar_url} alt={name} className="h-full w-full" fittingType="fill" />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-heading text-4xl font-extrabold text-muted-foreground">
                {initial}
              </div>
            )}
          </div>
          <div className="min-w-0 pb-1">
            <div className="flex items-center gap-2">
              <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">{name}</h1>
              {user?.country_code && (
                <span className="text-xl" title={user.country_name || user.country_code}>
                  {flagEmoji(user.country_code)}
                </span>
              )}
            </div>
            {user?.title && (
              <a
                href={user.title_url || `https://osu.ppy.sh/users/${user.id}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-muted-foreground hover:underline"
              >
                {user.title}
              </a>
            )}
            {!user && <p className="text-xs text-muted-foreground">Carregando perfil…</p>}
          </div>
        </div>
      </div>
    </div>
  );
}