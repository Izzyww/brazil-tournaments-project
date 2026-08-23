import BeatmapSearch from "./BeatmapSearch";
import Assembly from "./Assembly";

// The Master Pool tab: a single horizontally-sliding surface revealing three
// panels — beatmap search (left), assembly (middle), balancing (right).
export default function MasterPool({
  suggestions,
  assembly,
  slots,
  config,
  danMode,
  onAssign,
  onSlotLoad,
  onClearSlot,
  onUpdateMap,
  onDanAdd,
  onReorder,
  loadingAssignId,
  loadingSlot,
  loadingDanId,
  recalcId,
}) {
  const filledSlots = assembly.map((m) => m.slot);

  return (
    <div
      className="flex snap-x snap-mandatory gap-4 overflow-x-auto"
      style={{ height: "calc(100vh - 130px)", minHeight: 460 }}
    >
        <section className="flex min-w-[300px] flex-1 snap-start flex-col rounded-xl border border-border bg-card/40 p-4">
          <BeatmapSearch
            suggestions={suggestions}
            config={config}
            slots={slots}
            filledSlots={filledSlots}
            onAssign={onAssign}
            loadingAssignId={loadingAssignId}
            danMode={danMode}
            onDanAdd={onDanAdd}
            loadingDanId={loadingDanId}
          />
        </section>
        <section className="flex min-w-[460px] flex-[2] snap-start flex-col rounded-xl border border-border bg-card/40 p-4">
          <Assembly
            slots={slots}
            assembly={assembly}
            danMode={danMode}
            onSlotLoad={onSlotLoad}
            onClearSlot={onClearSlot}
            onUpdateMap={onUpdateMap}
            onDanAdd={onDanAdd}
            onReorder={onReorder}
            globalReq={config?.global_requirement}
            loadingSlot={loadingSlot}
            loadingDanId={loadingDanId}
            recalcId={recalcId}
          />
        </section>
      </div>
  );
}