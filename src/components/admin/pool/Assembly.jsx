import { useState } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { Loader2, X, Ban, Star, GripVertical } from "lucide-react";
import { MODS, resolveModdedAttrs, fmtSr, fmtAttr1, fmtBpm, fmtLength } from "@/lib/poolConstants";
import PlayableBanner from "@/components/pool/PlayableBanner";
import RequirementCell from "./RequirementCell";

// Middle panel of the Master Pool: the slot husks. Each empty slot has a
// beatmap-id input that loads a map into the slot; each filled slot shows the
// map, lets you change its mod (re-fetches modded SR), and can be cleared
// (back to suggestions) or removed.
export default function Assembly({ slots, assembly, danMode, onSlotLoad, onClearSlot, onUpdateMap, onDanAdd, onReorder, globalReq, loadingSlot, loadingDanId, recalcId }) {
  const [inputs, setInputs] = useState({});

  const bySlot = (label) => assembly.find((m) => m.slot === label);

  const submit = (label) => {
    const id = (inputs[label] || "").replace(/\D/g, "");
    if (!id) return;
    onSlotLoad(id, label);
    setInputs((s) => ({ ...s, [label]: "" }));
  };

  // DAN pools cover a single skillset, so there are no per-skillset slot husks
  // to pick from — maps are auto-appended in load order. The slot is just an
  // auto index (SKILLSET{n}) kept only for the public DanMapList badge; the
  // ranking math itself ignores `slot` entirely.
  if (danMode) {
    const submitDan = () => {
      const id = (inputs["__dan__"] || "").replace(/\D/g, "");
      if (!id) return;
      onDanAdd(id);
      setInputs((s) => ({ ...s, __dan__: "" }));
    };
    const danBusy = !!loadingDanId;
    const onDragEnd = (result) => {
      if (!result.destination || result.destination.index === result.source.index) return;
      const reordered = [...assembly];
      const [moved] = reordered.splice(result.source.index, 1);
      reordered.splice(result.destination.index, 0, moved);
      onReorder(reordered);
    };
    return (
      <div className="flex h-full flex-col">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-heading text-sm font-bold tracking-tight">Mappool Assembly</h3>
          <span className="text-[11px] text-muted-foreground">{assembly.length} mapas · arraste pela alça</span>
        </div>
        <div className="mb-3 flex items-center gap-1.5">
          <input
            value={inputs["__dan__"] || ""}
            onChange={(e) => setInputs((s) => ({ ...s, __dan__: e.target.value }))}
            onKeyDown={(e) => e.key === "Enter" && submitDan()}
            placeholder="beatmap id…"
            className="w-40 rounded border border-input bg-background px-2 py-1 font-mono text-[11px]"
          />
          <button
            type="button"
            disabled={danBusy}
            onClick={submitDan}
            className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-medium hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
          >
            {danBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : "carregar"}
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-border bg-background">
          {assembly.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Nenhum mapa carregado. Cole um beatmap id acima e clique em carregar.
            </div>
          ) : (
            <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="dan-assembly">
              {(provided) => (
            <table className="w-full border-collapse text-xs">
              <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="w-6 px-1 py-1.5"></th>
                  <th className="px-2 py-1.5">#</th>
                  <th className="min-w-[200px] px-2 py-1.5">Beatmap</th>
                  <th className="px-2 py-1.5 text-right">SR</th>
                  <th className="px-2 py-1.5 text-right">BPM</th>
                  <th className="px-2 py-1.5 text-right">Len</th>
                  <th className="px-2 py-1.5 text-right">CS</th>
                  <th className="px-2 py-1.5 text-right">AR</th>
                  <th className="px-2 py-1.5 text-right">OD</th>
                  <th className="px-2 py-1.5 text-center">Req</th>
                  <th className="px-2 py-1.5 text-center"></th>
                </tr>
              </thead>
              <tbody ref={provided.innerRef} {...provided.droppableProps}>
                {assembly.map((map, i) => {
                  const { modded, base } = resolveModdedAttrs(map);
                  return (
                    <Draggable draggableId={map.id} index={i} key={map.id}>
                      {(prov) => (
                    <tr
                      ref={prov.innerRef}
                      {...prov.draggableProps}
                      className={"border-t border-border/50 " + (map.disallowed ? "bg-destructive/5" : "")}
                    >
                      <td {...prov.dragHandleProps} className="cursor-grab px-1 py-1.5 text-muted-foreground/50 hover:text-foreground">
                        <GripVertical className="h-3.5 w-3.5" />
                      </td>
                      <td className="px-2 py-1.5">
                        <span className="font-mono text-[11px] font-bold text-primary">{i + 1}</span>
                        <div className="text-[9px] text-muted-foreground">{map.skillset}</div>
                      </td>
                      <td className="px-2 py-1.5">
                        <div className="flex items-center gap-2">
                          <PlayableBanner map={map} className="h-9 w-16 rounded" />
                          <div className="min-w-0">
                            <a
                              href={`https://osu.ppy.sh/beatmaps/${map.beatmap_id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="block max-w-[220px] truncate text-foreground hover:underline"
                              title={`${map.artist} - ${map.title}`}
                            >
                              {map.artist} — {map.title}
                            </a>
                            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                              <span className="font-mono">[{map.version}]</span>
                              <span>·</span>
                              {recalcId === map.id ? (
                                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                              ) : (
                                <select
                                  value={map.mod || "NM"}
                                  onChange={(e) => onUpdateMap(map.id, { mod: e.target.value })}
                                  title="Mudar o mod recalcula o SR"
                                  className="rounded border border-input bg-background px-1 py-0.5 font-mono text-[10px] font-bold"
                                >
                                  {MODS.map((mo) => (
                                    <option key={mo} value={mo}>{mo}</option>
                                  ))}
                                </select>
                              )}
                              {map.disallowed && <Ban className="text-destructive" />}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono">
                        <span className="inline-flex items-center gap-0.5 text-foreground">
                          {fmtSr(map.modded_sr ?? map.base_sr)}<Star className="h-2.5 w-2.5 text-amber-400" />
                        </span>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtBpm(modded?.bpm ?? base.bpm)}</td>
                      <td className="px-2 py-1.5 text-right font-mono text-foreground">
                        {modded?.length != null ? fmtLength(modded.length) : base.length != null ? fmtLength(base.length) : "–"}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtAttr1(modded?.cs ?? base.cs)}</td>
                      <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtAttr1(modded?.ar ?? base.ar)}</td>
                      <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtAttr1(modded?.od ?? base.od)}</td>
                      <td className="px-2 py-1.5 text-center">
                        <RequirementCell map={map} globalReq={globalReq} onSave={(d) => onUpdateMap(map.id, d)} />
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => onClearSlot(map)}
                          title="Tirar do pool (volta para sugestões)"
                          className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </tbody>
            </table>
              )}
            </Droppable>
            </DragDropContext>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-heading text-sm font-bold tracking-tight">Mappool Assembly</h3>
        <span className="text-[11px] text-muted-foreground">
          {assembly.length}/{slots.length} slots preenchidos
        </span>
      </div>

      {slots.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
          Nenhum slot definido. Vá em <span className="font-semibold">Config</span> e defina quantos slots cada skillset terá.
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-border bg-background">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-2 py-1.5">Slot</th>
                <th className="min-w-[200px] px-2 py-1.5">Beatmap</th>
                <th className="px-2 py-1.5 text-right">SR</th>
                <th className="px-2 py-1.5 text-right">BPM</th>
                <th className="px-2 py-1.5 text-right">Len</th>
                <th className="px-2 py-1.5 text-right">CS</th>
                <th className="px-2 py-1.5 text-right">AR</th>
                <th className="px-2 py-1.5 text-right">OD</th>
                {danMode && <th className="px-2 py-1.5 text-center">Req</th>}
                <th className="px-2 py-1.5 text-center"></th>
              </tr>
            </thead>
            <tbody>
              {slots.map((sl) => {
                const map = bySlot(sl.label);
                if (map) {
                  const { modded, base } = resolveModdedAttrs(map);
                  return (
                    <tr key={sl.label} className={"border-t border-border/50 " + (map.disallowed ? "bg-destructive/5" : "")}>
                      <td className="px-2 py-1.5">
                        <span className="font-mono text-[11px] font-bold text-primary">{sl.label}</span>
                        <div className="text-[9px] text-muted-foreground">{sl.skillset}</div>
                      </td>
                      <td className="px-2 py-1.5">
                        <div className="flex items-center gap-2">
                          <PlayableBanner map={map} className="h-9 w-16 rounded" />
                          <div className="min-w-0">
                            <a
                              href={`https://osu.ppy.sh/beatmaps/${map.beatmap_id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="block max-w-[220px] truncate text-foreground hover:underline"
                              title={`${map.artist} - ${map.title}`}
                            >
                              {map.artist} — {map.title}
                            </a>
                            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                              <span className="font-mono">[{map.version}]</span>
                              <span>·</span>
                              {recalcId === map.id ? (
                                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                              ) : (
                                <select
                                  value={map.mod || "NM"}
                                  onChange={(e) => onUpdateMap(map.id, { mod: e.target.value })}
                                  title="Mudar o mod recalcula o SR"
                                  className="rounded border border-input bg-background px-1 py-0.5 font-mono text-[10px] font-bold"
                                >
                                  {MODS.map((mo) => (
                                    <option key={mo} value={mo}>{mo}</option>
                                  ))}
                                </select>
                              )}
                              {map.disallowed && <Ban className="text-destructive" />}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono">
                        <span className="inline-flex items-center gap-0.5 text-foreground">
                          {fmtSr(map.modded_sr ?? map.base_sr)}<Star className="h-2.5 w-2.5 text-amber-400" />
                        </span>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtBpm(modded?.bpm ?? base.bpm)}</td>
                      <td className="px-2 py-1.5 text-right font-mono text-foreground">
                        {modded?.length != null ? fmtLength(modded.length) : base.length != null ? fmtLength(base.length) : "–"}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtAttr1(modded?.cs ?? base.cs)}</td>
                      <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtAttr1(modded?.ar ?? base.ar)}</td>
                      <td className="px-2 py-1.5 text-right font-mono text-foreground">{fmtAttr1(modded?.od ?? base.od)}</td>
                      {danMode && (
                        <td className="px-2 py-1.5 text-center">
                          <RequirementCell map={map} globalReq={globalReq} onSave={(d) => onUpdateMap(map.id, d)} />
                        </td>
                      )}
                      <td className="px-2 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => onClearSlot(map)}
                          title="Tirar do slot (volta para sugestões)"
                          className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                }
                return (
                  <tr key={sl.label} className="border-t border-border/50">
                    <td className="px-2 py-1.5">
                      <span className="font-mono text-[11px] font-bold text-muted-foreground">{sl.label}</span>
                      <div className="text-[9px] text-muted-foreground/60">{sl.skillset}</div>
                    </td>
                    <td className="px-2 py-1.5" colSpan={danMode ? 8 : 7}>
                      <div className="flex items-center gap-1.5">
                        <input
                          value={inputs[sl.label] || ""}
                          onChange={(e) => setInputs((s) => ({ ...s, [sl.label]: e.target.value }))}
                          onKeyDown={(e) => e.key === "Enter" && submit(sl.label)}
                          placeholder="beatmap id…"
                          className="w-32 rounded border border-input bg-background px-2 py-1 font-mono text-[11px]"
                        />
                        <button
                          type="button"
                          disabled={loadingSlot === sl.label}
                          onClick={() => submit(sl.label)}
                          className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-medium hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
                        >
                          {loadingSlot === sl.label ? <Loader2 className="h-3 w-3 animate-spin" /> : "carregar"}
                        </button>
                      </div>
                    </td>
                    <td className="px-2 py-1.5" />
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}