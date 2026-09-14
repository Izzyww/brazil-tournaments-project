import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import LobbyPlayer from "@/components/schedule/LobbyPlayer";

export default function LobbyPlayersDialog({ lobby, onClose }) {
  const { session } = useOsuAuth();
  const players = lobby?.players || [];
  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ["lobby-player-profiles", players],
    queryFn: () => base44.entities.TryoutSignup.filter({ username: { $in: players } }, "username", 100),
    enabled: !!lobby && players.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  const columns = Array.from({ length: Math.ceil(players.length / 4) }, (_, i) => players.slice(i * 4, i * 4 + 4));
  return (
    <Dialog open={!!lobby} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-4xl max-h-[80vh] overflow-y-auto bg-background text-foreground">
        <DialogHeader>
          <DialogTitle>Jogadores — {lobby?.lobby_id}</DialogTitle>
          <DialogDescription>{players.length} jogador(es) inscrito(s)</DialogDescription>
        </DialogHeader>
        {isLoading ? <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div> : !players.length ? (
          <p className="py-6 text-sm text-muted-foreground">Nenhum jogador inscrito neste lobby.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {columns.map((column, index) => (
              <div key={index} className="space-y-2 border-l border-border pl-3">
                {column.map((username) => (
                  <LobbyPlayer key={username} username={username} onSelect={onClose} profile={
                    username === session?.username ? session : profiles.find((p) => p.username?.toLowerCase() === username.toLowerCase())
                  } />
                ))}
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}