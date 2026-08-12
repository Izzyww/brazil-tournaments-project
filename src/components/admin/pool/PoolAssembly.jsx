import { useState } from "react";
import { Loader2, Plus, ArrowLeft } from "lucide-react";
import { SKILLSETS, SKILLSET_SHORT } from "@/lib/poolConstants";
import MapCard from "./MapCard";
import BeatmapPicker from "./BeatmapPicker";

// Right pane: the pool assembly — maps grouped by skillset, each skillset
// shows its assigned slots and an inline "add to this skillset" picker.
export default function PoolAssembly({
  maps,
  loading,
  suggestorName,
  onSaveMap,
  onUnassign,
  onRemove,
  onSetSlot,
}) {
  const [openSkillset, setOpenSkillset] = useState(null);

  const bySkillset = {};
  for (const s of SKILLSETS) bySkillset[s] = [];
  for (const m of maps) {
    const k = m.skillset || "OTHER";
    (bySkillset[k] = bySkillset[k] || []).push(m);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h3 className="font-heading text-sm font-extrabold tracking-tight">Montagem do Pool</h3>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
          {maps.length} mapas
        </span>
      </div>

      {loading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-3">
          {SKILLSETS.map((skillset) => {
            const slots = bySkillset[skillset] || [];
            const open = openSkillset === skillset;
            return (
              <div key={skillset} className="rounded-xl border border-border bg-background/40">
                <div className="flex items-center justify-between px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-secondary-foreground">
                      {SKILLSET_SHORT[skillset]}
                    </span>
                    <span className="text-sm font-semibold">{skillset}</span>
                    <span className="text-[11px] text-muted-foreground">{slots.length} mapas</span>
                  </div>
                  <button
                    onClick={() => setOpenSkillset(open ? null : skillset)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-secondary"
                  >
                    <Plus className="h-3 w-3" /> Adicionar
                  </button>
                </div>

                <div className="space-y-2 px-3 pb-3">
                  {slots.length === 0 && !open && (
                    <div className="rounded-lg border border-dashed border-border/50 px-3 py-2 text-[11px] text-muted-foreground">
                      Slot vazio.
                    </div>
                  )}
                  {slots.map((m) => (
                    <MapCard
                      key={m.id}
                      map={m}
                      onMove={() => onUnassign(m)}
                      onRemove={() => onRemove(m)}
                    />
                  ))}
                  {open && (
                    <BeatmapPicker
                      skillset={skillset}
                      suggestorName={suggestorName}
                      onSave={onSaveMap}
                      defaultMod="NM"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}