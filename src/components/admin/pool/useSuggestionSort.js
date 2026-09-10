import { useMemo, useState } from "react";
import { resolveModdedAttrs } from "@/lib/poolConstants";

// Ordenação compartilhada das sugestões (visões Padrão e Beta). Sem coluna
// ativa, mantém a ordem original (mais recentes primeiro). Os valores usados
// são os mesmos exibidos na linha (já com o mod aplicado); nulls vão para o
// fim nas duas direções.
export const SORT_KEYS = [
  { id: "beatmap_id", label: "Map ID" },
  { id: "sr", label: "SR" },
  { id: "bpm", label: "BPM" },
  { id: "len", label: "Len" },
  { id: "cs", label: "CS" },
  { id: "ar", label: "AR" },
  { id: "od", label: "OD" },
];

function valueOf(m, key) {
  if (key === "beatmap_id") return Number(m.beatmap_id) || null;
  if (key === "sr") return m.modded_sr ?? m.base_sr;
  const { modded, base } = resolveModdedAttrs(m);
  if (key === "bpm") return modded?.bpm ?? base.bpm;
  if (key === "len") return modded?.length ?? base.length;
  if (key === "cs") return modded?.cs ?? base.cs;
  if (key === "ar") return modded?.ar ?? base.ar;
  if (key === "od") return modded?.od ?? base.od;
  return null;
}

export default function useSuggestionSort(suggestions) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("desc");

  const sorted = useMemo(() => {
    const rows = [...suggestions];
    if (!sortKey) {
      rows.sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0));
      return rows;
    }
    rows.sort((a, b) => {
      const av = valueOf(a, sortKey);
      const bv = valueOf(b, sortKey);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      return sortDir === "asc" ? av - bv : bv - av;
    });
    return rows;
  }, [suggestions, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  return { sorted, sortKey, sortDir, toggleSort };
}