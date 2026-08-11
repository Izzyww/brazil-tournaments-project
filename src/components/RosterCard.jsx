import { Image } from "@/components/ui/image";

export default function RosterCard({ username, avatar_url, global_rank, country_rank }) {
  const profile = `https://osu.ppy.sh/users/${encodeURIComponent(username)}`;
  return (
    <a
      href={profile}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex w-44 flex-col items-center rounded-2xl border border-border bg-card/60 p-5 text-center backdrop-blur-md transition-colors hover:border-primary/50 hover:bg-card"
    >
      <div className="h-20 w-20 overflow-hidden rounded-full border-2 border-primary/30 transition-colors group-hover:border-primary/60">
        {avatar_url ? (
          <Image src={avatar_url} alt={username} className="h-full w-full" fittingType="fill" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-secondary font-heading text-2xl font-extrabold text-muted-foreground">
            {username ? username.charAt(0).toUpperCase() : "?"}
          </div>
        )}
      </div>
      <div className="mt-3 font-heading text-base font-extrabold leading-tight">{username}</div>
      <div className="mt-2 flex w-full items-stretch justify-center gap-1.5">
        <div className="flex flex-1 flex-col items-center rounded-md bg-[#aab8ff]/15 px-1.5 py-1.5">
          <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Global</span>
          <span className="font-heading text-base font-extrabold leading-none text-[#aab8ff]">
            {global_rank ? `#${global_rank.toLocaleString()}` : "—"}
          </span>
        </div>
        <div className="flex flex-1 flex-col items-center rounded-md bg-secondary px-1.5 py-1.5">
          <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Nacional</span>
          <span className="font-heading text-base font-extrabold leading-none text-foreground">
            {country_rank ? `#${country_rank.toLocaleString()}` : "—"}
          </span>
        </div>
      </div>
    </a>
  );
}