import { Image } from "@/components/ui/image";
import { profileUrlFor } from "@/lib/owcEditions";

export default function RosterCard({ username, avatar_url, global_rank, country_rank, shared, owcCount, reserve }) {
  const profile = profileUrlFor(username);
  return (
    <a
      href={profile}
      target="_blank"
      rel="noopener noreferrer"
      className={`group relative flex w-full max-w-[12rem] flex-col items-center rounded-2xl bg-card/60 p-5 text-center backdrop-blur-md transition-colors hover:bg-card ${
        shared ? "border-2 border-primary" : "border border-border hover:border-primary/50"
      }`}
    >
      {shared && (
        <span className="absolute -top-2.5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-primary px-2 py-0.5 text-[9px] font-bold text-primary-foreground shadow-sm">
          em comum
        </span>
      )}
      {reserve && (
        <span className="absolute left-1.5 top-1.5 z-10 rounded-full border border-border bg-secondary px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground shadow-sm">
          Reserva
        </span>
      )}
      {owcCount >= 2 && (
        <span className="absolute right-1.5 top-1.5 z-10 rounded-full border border-border bg-secondary px-1.5 py-0.5 text-[9px] font-bold text-foreground shadow-sm">
          {owcCount}x OWC
        </span>
      )}
      <div className="h-20 w-20 overflow-hidden rounded-full border-2 border-primary/30 transition-colors group-hover:border-primary/60">
        {avatar_url ? (
          <Image src={avatar_url} alt={username} className="h-full w-full object-cover" fittingType="fill" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-secondary font-heading text-2xl font-extrabold text-muted-foreground">
            {username ? username.charAt(0).toUpperCase() : "?"}
          </div>
        )}
      </div>
      <div className="mt-3 max-w-full truncate font-heading text-sm font-extrabold leading-tight">{username}</div>
      <div className="mt-2 flex w-full items-stretch justify-center gap-1.5">
        <div className="flex min-w-0 flex-1 flex-col items-center rounded-md bg-[#aab8ff]/15 px-1 py-1.5">
          <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Global</span>
          <span className="font-mono text-xs font-bold leading-none tabular-nums text-[#aab8ff]">
            {global_rank ? `#${global_rank.toLocaleString("pt-BR")}` : "—"}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-center rounded-md bg-secondary px-1 py-1.5">
          <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Nacional</span>
          <span className="font-mono text-xs font-bold leading-none tabular-nums text-foreground">
            {country_rank ? `#${country_rank.toLocaleString("pt-BR")}` : "—"}
          </span>
        </div>
      </div>
    </a>
  );
}