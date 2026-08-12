import { Loader2, Inbox } from "lucide-react";
import MapCard from "./MapCard";
import BeatmapPicker from "./BeatmapPicker";

// Left pane: maps suggested with no slot assigned yet.
export default function SuggestionInbox({
  suggestions,
  loading,
  suggestorName,
  onSaveMap,
  onAssign,
  onRemove,
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Inbox className="h-4 w-4 text-muted-foreground" />
        <h3 className="font-heading text-sm font-extrabold tracking-tight">Sugestões</h3>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
          {suggestions.length}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        Cole o ID do beatmap, escolha o mod e busque. Salve como sugestão para avaliar depois ou aloque direto num slot.
      </p>

      <BeatmapPicker skillset={null} suggestorName={suggestorName} onSave={onSaveMap} defaultMod="NM" />

      {loading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : suggestions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/60 p-6 text-center text-xs text-muted-foreground">
          Nenhuma sugestão ainda.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {suggestions.map((m) => (
            <MapCard key={m.id} map={m} onAssign={() => onAssign(m)} onRemove={() => onRemove(m)} />
          ))}
        </div>
      )}
    </div>
  );
}