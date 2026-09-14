import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Loader2, UserRound } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";

export default function LobbyPlayer({ username, profile, onSelect }) {
  const { data, isFetching } = useQuery({
    queryKey: ["lobby-player", username],
    queryFn: async () => (await base44.functions.invoke("osu_api", { action: "user", osu_user_id: username })).data,
    enabled: !profile?.osu_user_id,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const id = profile?.osu_user_id || data?.id;
  const avatar = profile?.avatar_url || data?.avatar_url || (id ? `https://a.ppy.sh/${id}` : null);
  return (
    <Link to={`/player/${encodeURIComponent(id || username)}`} onClick={onSelect} className="flex min-w-0 items-center gap-3 rounded-md p-2 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-muted-foreground">
        {avatar ? <Image src={avatar} alt="" className="h-10 w-10 rounded-full" /> : isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserRound className="h-5 w-5" />}
      </span>
      <span className="truncate text-sm font-medium" title={username}>{username}</span>
    </Link>
  );
}