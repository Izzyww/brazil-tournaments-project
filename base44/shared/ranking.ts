// Ranking math — ported from the Electron tryouts app (calculateResults).
// Per-map z-score → clamp to [zMin,zMax] → beta(0.5,0.5) inverse CDF (arcsine quantile)
// → multiply by the map's per-skillset weights → accumulate per player/skillset.
// Each skillset's running sum is normalized by its total weight, so every skillset
// contributes EQUALLY to the total (map count no longer sets a skillset's importance —
// prevents accidental skew toward skillsets that happen to have many maps).
//
// beta.inv(p, alpha=0.5, beta=0.5) is the arcsine distribution quantile, which has the
// exact closed form  sin^2(pi * p / 2). This matches jstat.beta.inv(p,0.5,0.5) exactly
// (the U-shape: average scores cluster near 0.5, extremes punch toward 0 or 1).

export const GLOBAL_PARAMS = { zMin: -3, zMax: 3, alpha: 0.5, beta: 0.5 };

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// arcsine quantile — beta(0.5,0.5) inverse CDF.
export function betaInv(p) {
  const c = clamp(p, 0, 1);
  return Math.sin((Math.PI * c) / 2) ** 2;
}

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

// Sample standard deviation (Bessel's correction) — matches the legacy stdev calc.
function sampleStdev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  const sq = arr.reduce((s, v) => s + (v - m) ** 2, 0);
  return Math.sqrt(sq / (arr.length - 1));
}

// maps: [{ id, slot, skillset, weights: { [skillset]: number } }]
//   A map's `weights` maps skillset -> multiplier (e.g. { STAMINA: 1 }).
//   Maps may contribute to multiple skillsets.
// scores: [{ mapId, userId, username, score }]
//   `score` is the raw osu! score for that player on that map (number, already enabled-only).
// Returns:
//   { players: [{ userId, username, total, skillsets: {skillset: score}, perMap: {mapId: impact} }],
//     maps: [{ id, slot, skillset, mean, stdev, n }],
//     skillsets: [..ordered skillset names..] }
export function calculateResults(maps, scores) {
  const { zMin, zMax } = GLOBAL_PARAMS;
  const span = zMax - zMin;

  const skillsets = [];
  const seen = new Set();
  for (const m of maps) {
    if (m.weights) {
      for (const k of Object.keys(m.weights)) {
        if (!seen.has(k)) {
          seen.add(k);
          skillsets.push(k);
        }
      }
    }
  }

  const players = {};
  function playerOf(uid, username) {
    if (!players[uid]) {
      players[uid] = {
        userId: uid,
        username: username || uid,
        total: 0,
        skillsets: {},
        perMap: {},
      };
      for (const s of skillsets) players[uid].skillsets[s] = 0;
    }
    return players[uid];
  }

  const mapStats = [];
  const skillsetWeightSum = {};
  for (const map of maps) {
    for (const [sk, w] of Object.entries(map.weights || {})) {
      skillsetWeightSum[sk] = (skillsetWeightSum[sk] || 0) + Number(w);
    }
  }

  for (const map of maps) {
    const mapScores = scores.filter((s) => String(s.mapId) === String(map.id));
    const vals = mapScores.map((s) => Number(s.score)).filter((v) => Number.isFinite(v));
    const m = mean(vals);
    const sd = sampleStdev(vals);

    mapStats.push({
      id: map.id,
      slot: map.slot,
      skillset: map.skillset,
      mean: m,
      stdev: sd,
      n: vals.length,
    });

    for (const row of mapScores) {
      const uid = String(row.userId);
      const p = playerOf(uid, row.username);
      const score = Number(row.score);
      let impact;
      if (!Number.isFinite(score)) {
        impact = 0;
      } else if (sd === 0) {
        // everyone tied → no information → neutral 0.5 impact
        impact = betaInv(0.5);
      } else {
        const z = (score - m) / sd;
        const zNorm = clamp((z - zMin) / span, 0, 1);
        impact = betaInv(zNorm);
      }
      p.perMap[map.id] = impact;

      if (map.weights) {
        for (const [skill, w] of Object.entries(map.weights)) {
          if (!p.skillsets[skill]) p.skillsets[skill] = 0;
          p.skillsets[skill] += impact * w;
          p.total += impact * w;
        }
      }
    }
  }

  // Normalize: per-skillset weighted sum ÷ that skillset's total weight (average
  // impact in [0,1]). Official total = GEOMETRIC MEAN of the skillset values:
  // rewards the all-around player — dominating one skillset no longer compensates
  // for being below average elsewhere (an organizer requirement). A zero value
  // (category never played) collapses the total to 0: partial participants rank
  // at the bottom by design, ahead-ranked by the completion flag upstream.
  for (const p of Object.values(players)) {
    let logSum = 0;
    let hasZero = false;
    for (const sk of skillsets) {
      const W = skillsetWeightSum[sk] || 0;
      const val = W ? (p.skillsets[sk] || 0) / W : 0;
      p.skillsets[sk] = val;
      if (val <= 0) hasZero = true;
      else logSum += Math.log(val);
    }
    p.total = hasZero ? 0 : Math.exp(logSum / skillsets.length);
  }

  const playerList = Object.values(players).sort((a, b) => b.total - a.total);

  return { players: playerList, maps: mapStats, skillsets };
}

// For a single map, return the impact score per player (used for the per-map distribution graph).
export function mapDistribution(map, scores) {
  const { zMin, zMax } = GLOBAL_PARAMS;
  const span = zMax - zMin;
  const vals = scores.map((s) => Number(s.score)).filter((v) => Number.isFinite(v));
  const m = mean(vals);
  const sd = sampleStdev(vals);
  return scores.map((s) => {
    const score = Number(s.score);
    let impact;
    if (!Number.isFinite(score)) impact = 0;
    else if (sd === 0) impact = betaInv(0.5);
    else {
      const z = (score - m) / sd;
      impact = betaInv(clamp((z - zMin) / span, 0, 1));
    }
    return { userId: s.userId, username: s.username, score, z: sd === 0 ? 0 : (score - m) / sd, impact };
  }).sort((a, b) => b.impact - a.impact);
}