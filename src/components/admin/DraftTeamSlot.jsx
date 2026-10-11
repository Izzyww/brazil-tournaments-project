import { Crown, Plus, X } from "lucide-react";
import { Image } from "@/components/ui/image";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";

export default function DraftTeamSlot({ player, captain = false, options, busy, onChoose, onClear }) {
  const label = captain ? "Capitão" : "Jogador";
  return (
    <div
      onDragOver={(event) => { event.preventDefault(); event.stopPropagation(); }}
      onDrop={(event) => {
        event.preventDefault(); event.stopPropagation();
        if (busy || (player && !captain)) return;
        const selected = options.find((item) => item.id === event.dataTransfer.getData("text/plain"));
        if (selected) onChoose(selected);
      }}
      className={`flex h-14 items-center gap-2 rounded-lg border px-3 ${player ? "border-border bg-secondary/50" : "border-dashed border-border bg-card/40"}`}
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" disabled={busy || (!!player && !captain)} aria-label={`${player ? "Trocar" : "Escolher"} ${label.toLowerCase()}`} className="flex h-full min-w-0 flex-1 items-center gap-3 text-left text-sm">
            {player?.avatar_url ? <Image src={player.avatar_url} alt="" className="h-8 w-8 shrink-0 rounded-lg" /> : captain ? <Crown className="h-5 w-5 shrink-0 text-muted-foreground" /> : <Plus className="h-5 w-5 shrink-0 text-muted-foreground/50" />}
            <span className={`truncate ${player ? "font-medium" : "text-muted-foreground/60"}`}>{player?.username || label}</span>
            {captain && player && <Crown className="ml-auto h-4 w-4 shrink-0 text-primary" />}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-64 overflow-y-auto">
          {options.length ? options.map((item) => <DropdownMenuItem key={item.id} disabled={busy} onSelect={() => onChoose(item)}>{item.username}</DropdownMenuItem>) : <DropdownMenuItem disabled>Nenhum jogador disponível</DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>
      {player && <button type="button" disabled={busy} onClick={onClear} aria-label={`Remover ${player.username} do slot`} className="p-1 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>}
    </div>
  );
}