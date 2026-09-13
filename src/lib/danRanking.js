// Dan ranking math. Per-map z-score -> arcsine impact (same shape as the
// site's tryouts system) with an accuracy multiplier, weight fixed at 1.
// A player only counts once they have submitted every map in the pool.
// Cross-Dan aggregate rewards breadth (completed skillsets) exponentially
// and quality (per-skillset point share).

const Z_MIN = -3;
const Z_MAX = 3;
const Z_SPAN = Z_MAX - Z_MIN;
const ACC_EXP = 4;        // accuracy multiplier: (acc/100)^4
const BREADTH_BASE = 1.4; // breadth multiplier per completed skillset
const QUALITY_EXP = 2;    // quality compression per skillset
export const MIN_MAPS = 10; // minimum maps played to appear on a pool leaderboard

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function mean(a) {
  return a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
}
function sampleStdev(a) {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
}
// arcsine / beta(0.5,0.5) quantile in [0,1].
function betaInv(p) {
  const c = clamp(p, 0, 1);
  return Math.sin((Math.PI * c) / 2) ** 2;
}

// Per-map base impact from a player's raw score given the field stats.
// everyone-tied (stdev 0) -> neutral 0.5 impact, matching the tryouts math.
export function baseImpact(score, fieldMean, fieldStdev) {
  if (!Number.isFinite(score)) return 0;
  if (fieldStdev === 0) return betaInv(0.5);
  const z = (score - fieldMean) / fieldStdev;
  return betaInv(clamp((z - Z_MIN) / Z_SPAN, 0, 1));
}

// Accuracy folds into the points: baseImpact * (acc/100)^4.
// Perfect acc (100) preserves baseImpact; 98% retains ~92%; 90% retains ~66%;
// low acc still earns points but loses to comparable higher-acc plays.
export function accAdjustedImpact(impact, accuracyPct) {
  const acc = clamp(Number(accuracyPct) || 0, 0, 100);
  return impact * Math.pow(acc / 100, ACC_EXP);
}

// Whether a submitted score satisfies a map's completion gate.
export function meetsRequirement(rec, map) {
  if (!rec) return false;
  const t = map.requirement_type;
  if (!t || t === "none") return rec.score != null;
  if (t === "fc") return !!rec.fc;
  if (t === "min_score") return (rec.score ?? 0) >= (map.min_score ?? 0);
  if (t === "min_score_acc")
    return (rec.score ?? 0) >= (map.min_score ?? 0) && (rec.accuracy ?? 0) >= (map.min_acc ?? 0);
  return true;
}

// Completion takes priority when choosing between one player's attempts.
// Between attempts with the same requirement status, keep the higher score.
export function isPreferredDanScore(candidate, previous, map = {}) {
  if (!candidate || candidate.enabled === false) return false;
  if (!previous || previous.enabled === false) return true;
  const qualifies = meetsRequirement(candidate, map);
  const previousQualifies = meetsRequirement(previous, map);
  if (qualifies !== previousQualifies) return qualifies;
  return (candidate.score ?? 0) > (previous.score ?? 0);
}

// Best submitted score per (player, map). Disabled submissions ignored.
function bestPerPlayerMap(scores, maps) {
  const mapById = new Map(maps.map(map => [String(map.id), map]));
  const m = new Map();
  for (const s of scores) {
    if (s.enabled === false) continue;
    const key = `${s.osu_user_id}|${s.pool_map_id}`;
    const prev = m.get(key);
    if (isPreferredDanScore(s, prev, mapById.get(String(s.pool_map_id)))) m.set(key, s);
  }
  return m;
}

// Per-pool leaderboard. Players who submitted at least MIN_MAPS maps appear
// (10-map floor); points are summed over played maps ("calculated as normal").
// Completing the Dan still requires every map (row.done). Returns { rows, mapStats }.
export function computePoolRanking(maps, scores) {
  if (!maps.length) return { rows: [], mapStats: [] };
  const best = bestPerPlayerMap(scores, maps);

  // Field stats per map over each player's best score.
  const mapStats = maps.map((m) => {
    const vals = [];
    for (const s of best.values()) {
      if (String(s.pool_map_id) === String(m.id)) vals.push(Number(s.score) || 0);
    }
    return { id: m.id, mean: mean(vals), stdev: sampleStdev(vals), n: vals.length };
  });
  const statById = new Map(mapStats.map((s) => [String(s.id), s]));

  // Group best scores by player.
  const byUser = new Map();
  for (const s of best.values()) {
    const key = String(s.osu_user_id);
    if (!byUser.has(key)) {
      byUser.set(key, {
        osu_user_id: key,
        username: s.username,
        avatar_url: s.avatar_url,
        recs: new Map(),
      });
    }
    byUser.get(key).recs.set(String(s.pool_map_id), s);
  }

  const maxPoints = maps.length;
  const rows = [];
  for (const u of byUser.values()) {
    // 10-map floor: appear on the leaderboard once you've submitted at least
    // MIN_MAPS maps. Points are summed only over played maps.
    const played = maps.filter((m) => u.recs.has(String(m.id))).length;
    if (played < MIN_MAPS) continue;
    let points = 0;
    let accSum = 0;
    let completed = 0;
    for (const m of maps) {
      const rec = u.recs.get(String(m.id));
      if (!rec) continue;
      const st = statById.get(String(m.id));
      const imp = baseImpact(Number(rec.score) || 0, st.mean, st.stdev);
      const acc = rec.accuracy == null ? 100 : Number(rec.accuracy);
      points += accAdjustedImpact(imp, acc);
      accSum += acc;
      if (meetsRequirement(rec, m)) completed += 1;
    }
    rows.push({
      osu_user_id: u.osu_user_id,
      username: u.username,
      avatar_url: u.avatar_url,
      points,
      maxPoints,
      played,
      completed,
      totalMaps: maps.length,
      avgAcc: played ? accSum / played : 0,
      // Completing the Dan requires every map played AND every requirement met.
      done: played === maps.length && completed === maps.length,
    });
  }
  rows.sort((a, b) => b.points - a.points || b.completed - a.completed);
  rows.forEach((r, i) => {
    r.rank = i + 1;
  });
  return { rows, mapStats };
}

// Cross-Dan aggregate: exponential breadth + quality.
// skillsetResults: [{ score, maxScore, completed }] per skillset-pool.
// Only completed skillsets count. Returns 0 if none completed (no rank).
// Tuned so: 1 outstanding dan > 3 bad dans, but 7 bad dans > 1 outstanding dan.
export function computeCrossDanScore(skillsetResults) {
  const eligible = (skillsetResults || []).filter(
    (r) => r.completed === true && r.maxScore > 0
  );
  const n = eligible.length;
  if (n === 0) return 0;
  const qualitySum = eligible.reduce((acc, r) => {
    const q = clamp((r.score || 0) / r.maxScore, 0, 1);
    return acc + Math.pow(q, QUALITY_EXP);
  }, 0);
  const breadthMult = Math.pow(BREADTH_BASE, n - 1);
  return qualitySum * breadthMult;
}

// Per-mod leaderboard across a set of maps (e.g. all dan-pool maps). Groups
// maps by their mod and, for each mod, ranks players by total acc-adjusted
// points summed over the maps of that mod the player submitted. Partial
// participation is allowed; `played`/`totalMaps` are exposed so breadth is
// transparent. Returns [{ mod, rows, totalMaps }] ordered canonically.
export function computeModRankings(maps, scores) {
  const best = bestPerPlayerMap(scores, maps);
  const byMod = new Map();
  for (const m of maps) {
    const mod = m.mod || "NM";
    if (!byMod.has(mod)) byMod.set(mod, []);
    byMod.get(mod).push(m);
  }
  const MOD_ORDER = ["NM", "HD", "HR", "DT", "FM", "HDHR", "HDDT", "FL", "HT"];
  const out = [];
  for (const [mod, modMaps] of byMod) {
    const statById = new Map();
    for (const m of modMaps) {
      const vals = [];
      for (const s of best.values()) {
        if (String(s.pool_map_id) === String(m.id)) vals.push(Number(s.score) || 0);
      }
      statById.set(String(m.id), { mean: mean(vals), stdev: sampleStdev(vals) });
    }
    const byUser = new Map();
    for (const s of best.values()) {
      if (!modMaps.some((m) => String(m.id) === String(s.pool_map_id))) continue;
      const key = String(s.osu_user_id);
      if (!byUser.has(key)) {
        byUser.set(key, {
          osu_user_id: key,
          username: s.username,
          avatar_url: s.avatar_url,
          recs: new Map(),
        });
      }
      const prev = byUser.get(key).recs.get(String(s.pool_map_id));
      if (!prev || (s.score ?? 0) > (prev.score ?? 0))
        byUser.get(key).recs.set(String(s.pool_map_id), s);
    }
    const rows = [];
    for (const u of byUser.values()) {
      let points = 0;
      let accSum = 0;
      let played = 0;
      for (const m of modMaps) {
        const rec = u.recs.get(String(m.id));
        if (!rec) continue;
        played += 1;
        const st = statById.get(String(m.id));
        const imp = baseImpact(Number(rec.score) || 0, st.mean, st.stdev);
        const acc = rec.accuracy == null ? 100 : Number(rec.accuracy);
        points += accAdjustedImpact(imp, acc);
        accSum += acc;
      }
      rows.push({
        osu_user_id: u.osu_user_id,
        username: u.username,
        avatar_url: u.avatar_url,
        points,
        played,
        totalMaps: modMaps.length,
        avgAcc: played ? accSum / played : 0,
      });
    }
    rows.sort((a, b) => b.points - a.points || b.played - a.played);
    rows.forEach((r, i) => {
      r.rank = i + 1;
    });
    out.push({ mod, rows, totalMaps: modMaps.length });
  }
  out.sort((a, b) => {
    const ai = MOD_ORDER.indexOf(a.mod);
    const bi = MOD_ORDER.indexOf(b.mod);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.mod.localeCompare(b.mod);
  });
  return out;
}