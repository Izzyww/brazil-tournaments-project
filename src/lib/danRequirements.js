// Global vs per-map completion gates for Dan pools. A pool can set a
// global_requirement in its config; any map without its own override
// (requirement_type === "none") inherits the global one. Per-map edits always
// win, so admins can still tweak individual maps.

export function getGlobalRequirement(pool) {
  const g = pool?.config?.global_requirement;
  if (!g || !g.requirement_type || g.requirement_type === "none") return null;
  return {
    requirement_type: g.requirement_type,
    min_score: Number(g.min_score) || 0,
    min_acc: Number(g.min_acc) || 0,
  };
}

// The requirement that actually applies to a map: its own override if set,
// otherwise the pool's global requirement.
export function effectiveRequirement(map, pool) {
  const t = map?.requirement_type;
  if (t && t !== "none") {
    return { requirement_type: t, min_score: map.min_score, min_acc: map.min_acc };
  }
  const g = getGlobalRequirement(pool);
  if (g) return g;
  return { requirement_type: "none", min_score: map?.min_score, min_acc: map?.min_acc };
}

// Returns a new maps array with each map's effective requirement baked into its
// own fields, so consumers that read map.requirement_type / min_score / min_acc
// (ranking math, badges, progress) work without changes. Maps with their own
// override are left untouched.
export function applyGlobalRequirement(maps, pool) {
  const g = getGlobalRequirement(pool);
  if (!g) return maps;
  return (maps || []).map((m) => {
    const t = m.requirement_type;
    if (t && t !== "none") return m;
    return { ...m, requirement_type: g.requirement_type, min_score: g.min_score, min_acc: g.min_acc };
  });
}