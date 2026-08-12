import BeatmapSearch from "./BeatmapSearch";
import Assembly from "./Assembly";
import BalancingGraphs from "./BalancingGraphs";

// The Master Pool tab: a single horizontally-sliding surface revealing three
// panels — beatmap search (left), assembly (middle), balancing (right).
export default function MasterPool({
  suggestions,
  assembly,
  slots,
  config,
  onAssign,
  onSlotLoad,
  onClearSlot,
  loadingAssignId,
  loadingSlot,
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
          />
        </section>
        <section className="flex min-w-[460px] flex-[2] snap-start flex-col rounded-xl border border-border bg-card/40 p-4">
          <Assembly
            slots={slots}
            assembly={assembly}
            onSlotLoad={onSlotLoad}
            onClearSlot={onClearSlot}
            loadingSlot={loadingSlot}
          />
        </section>
        <section className="flex min-w-[280px] flex-1 snap-start flex-col rounded-xl border border-border bg-card/40 p-4">
          <BalancingGraphs assembly={assembly} config={config} />
        </section>
      </div>
  );
}