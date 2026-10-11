import { Crown } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function DraftCaptainSlot({ side, members, captain, busy, onSelect }) {
  return (
    <div className="mt-4 rounded-lg border border-primary/40 bg-primary/5 p-3">
      <label htmlFor={`draft-captain-${side}`} className="mb-3 flex items-center gap-2 text-sm font-bold text-primary">
        <Crown className="h-5 w-5" /> Capitão do Time {side.toUpperCase()}
      </label>
      <div className="flex items-center gap-3">
        {captain?.avatar_url && <Image src={captain.avatar_url} alt={captain.username} className="h-10 w-10 shrink-0 rounded-lg" />}
        <select
          id={`draft-captain-${side}`}
          value={captain?.id || ""}
          disabled={busy || members.length === 0}
          onChange={(event) => {
            const selected = members.find((player) => player.id === event.target.value);
            if (selected) onSelect(selected);
            else if (captain) onSelect(captain);
          }}
          className="h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
        >
          <option value="">{members.length ? "Selecionar capitão" : "Adicione jogadores ao time"}</option>
          {members.map((player) => <option key={player.id} value={player.id}>{player.username}</option>)}
        </select>
      </div>
    </div>
  );
}