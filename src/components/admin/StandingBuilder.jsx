import { STAGE_OPTIONS, computeStanding, deriveStageFromStanding } from "@/lib/owcStandings";

export default function StandingBuilder({ value, onChange }) {
  const { stageId, matchId } = deriveStageFromStanding(value?.placement, value?.result_label);
  const stage = STAGE_OPTIONS.find((s) => s.id === stageId);
  const emit = (sid, mid) => onChange(computeStanding(sid, mid));

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="text-xs text-muted-foreground">Fase</label>
        <select
          value={stageId}
          onChange={(e) => emit(e.target.value, "")}
          className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Selecione…</option>
          {STAGE_OPTIONS.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>
      {stage && stage.matches && (
        <div>
          <label className="text-xs text-muted-foreground">Match</label>
          <select
            value={matchId}
            onChange={(e) => emit(stageId, e.target.value)}
            className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">Selecione…</option>
            {stage.matches.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </div>
      )}
      {value?.result_label && (
        <div className="text-sm text-muted-foreground sm:col-span-2">
          Standing definido:{" "}
          <span className="font-heading font-bold text-primary">{value.result_label}</span>
        </div>
      )}
    </div>
  );
}