import { Image } from "@/components/ui/image";

export default function RosterCard({ username, avatar_url, global_rank }) {
  return (
    <div className="flex w-44 flex-col items-center rounded-2xl border border-border bg-card/60 p-6 text-center backdrop-blur-md transition-colors hover:border-primary/40">
      <div className="h-24 w-24 overflow-hidden rounded-full border-2 border-primary/30">
        {avatar_url ? (
          <Image src={avatar_url} alt={username} className="h-full w-full" fittingType="fill" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-secondary font-heading text-2xl font-extrabold text-muted-foreground">
            {username ? username.charAt(0).toUpperCase() : "?"}
          </div>
        )}
      </div>
      <div className="mt-4 font-heading text-lg font-extrabold leading-tight">{username}</div>
      <div className="mt-1 text-sm text-muted-foreground">
        {global_rank ? `#${global_rank.toLocaleString()}` : "Unranked"}
      </div>
    </div>
  );
}