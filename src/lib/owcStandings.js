// Shared OWC standing builder used by the admin Rosters editor.
// A stage optionally branches into a "#1 / #2 match" pick that resolves to a
// concrete standing label, matching how OWC lower-bracket rounds work.

export const STAGE_OPTIONS = [
  { id: "ongoing", label: "Em andamento", matches: null, standing: "Em andamento", ongoing: true },
  { id: "group", label: "Group Stage", matches: null, standing: "Did not advance" },
  { id: "r32", label: "Round of 32", matches: null, standing: "17th–32nd" },
  { id: "r16", label: "Round of 16", matches: null, standing: "9th–16th" },
  {
    id: "qf", label: "Quarterfinals", matches: [
      { id: "1", label: "#1 match", suffix: "#1 (UB)", standing: "17th–24th" },
      { id: "2", label: "#2 match", suffix: "#2 (LB)", standing: "13th–16th" },
    ],
  },
  {
    id: "sf", label: "Semifinals", matches: [
      { id: "1", label: "#1 match", suffix: "#1 (LB)", standing: "9th–12th" },
      { id: "2", label: "#2 match", suffix: "#2 (LB)", standing: "7th–8th" },
    ],
  },
  {
    id: "f", label: "Finals", matches: [
      { id: "1", label: "#1 match", suffix: "#1 (LB)", standing: "5th–6th" },
      { id: "2", label: "#2 match", suffix: "#2 (LB)", standing: "3rd–4th" },
    ],
  },
  {
    id: "gf", label: "Grand Finals", matches: [
      { id: "1", label: "Campeão", suffix: "1st", standing: "1st" },
      { id: "2", label: "Vice-campeão", suffix: "2nd", standing: "2nd" },
    ],
  },
];

export function computeStanding(stageId, matchId) {
  const stage = STAGE_OPTIONS.find((s) => s.id === stageId);
  if (!stage) return { placement: "", result_label: "", ongoing: false };
  if (!stage.matches) {
    return { placement: stage.label, result_label: stage.standing, ongoing: !!stage.ongoing };
  }
  const match = stage.matches.find((m) => m.id === matchId);
  if (!match) return { placement: stage.label, result_label: "", ongoing: false };
  return { placement: `${stage.label} ${match.suffix}`, result_label: match.standing, ongoing: false };
}

// Reverse-derives the editor selects from stored placement/result_label.
export function deriveStageFromStanding(placement, result_label) {
  for (const stage of STAGE_OPTIONS) {
    if (!stage.matches) {
      if (result_label === stage.standing || placement === stage.label) {
        return { stageId: stage.id, matchId: "" };
      }
    } else {
      for (const m of stage.matches) {
        if (result_label === m.standing || placement === `${stage.label} ${m.suffix}`) {
          return { stageId: stage.id, matchId: m.id };
        }
      }
    }
  }
  return { stageId: "", matchId: "" };
}