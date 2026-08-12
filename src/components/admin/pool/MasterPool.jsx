import { useState } from "react";
import { Search, LayoutList, BarChart3, ChevronLeft, ChevronRight } from "lucide-react";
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
  const [scrollRef, setScrollRef] = useState(null);
  const filledSlots = assembly.map((m) => m.slot);

  const scrollBy = (dir) => {
    if (scrollRef) scrollRef.scrollBy({ left: dir * 360, behavior: "smooth" });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 text-[11px] font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Search className="h-3.5 w-3.5" /> Beatmap Search</span>
          <ChevronRight className="h-3 w-3" />
          <span className="inline-flex items-center gap-1"><LayoutList className="h-3.5 w-3.5" /> Assembly</span>
          <ChevronRight className="h-3 w-3" />
          <span className="inline-flex items-center gap-1"><BarChart3 className="h-3.5 w-3.5" /> Balancing</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => scrollBy(-1)} className="rounded-md border border-border p-1 text-muted-foreground hover:bg-secondary"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => scrollBy(1)} className="rounded-md border border-border p-1 text-muted-foreground hover:bg-secondary"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      <div
        ref={setScrollRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4"
        style={{ height: "calc(100vh - 220px)", minHeight: 440 }}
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
    </div>
  );
}