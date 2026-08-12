import { parseCsv } from "@/lib/csv";
import { parseQualifiersStats } from "@/lib/qualifiersStats";

export const KINDS = [
  { id: "score", label: "Score (leaderboard + avg)", files: [
    { key: "score", label: "score.csv", cols: "rank,name,osu_id,score,avg" },
  ] },
  { id: "custom", label: "Pontos customizados", files: [
    { key: "custom", label: "points.csv", cols: "rank,name,osu_id,points" },
  ] },
  { id: "skillset", label: "Skillset (estilo 2025)", files: [
    { key: "overall", label: "overall.csv", cols: "rank,name,osu_id,current,score" },
    { key: "skillsets", label: "skillsets.csv", cols: "skillset,rank,player,score" },
    { key: "maps", label: "maps.csv", cols: "map_key,rank,player,score" },
    { key: "mapmeta", label: "mapmeta.csv", cols: "key,name,mult,cat" },
  ] },
  { id: "qualifiers_multi", label: "Qualifiers osu! (multi-pool)", dynamic: true,
    hint: "Exports de stats do osu! (Fácil/Difícil). Um CSV por pool, com rótulo." },
];

export const kindById = (id) => KINDS.find((k) => k.id === id);

function num(v) {
  if (v === "" || v == null) return null;
  const n = Number(v);
  return isNaN(n) ? null : n;
}

// Build the stored `data` object for a husk from uploaded file texts.
export function buildData(kind, fileTexts) {
  if (kind === "score") {
    const players = parseCsv(fileTexts.score || "").map((r) => ({
      rank: num(r.rank) ?? 0,
      name: r.name,
      osu_id: num(r.osu_id),
      score: num(r.score),
      avg: num(r.avg),
    }));
    return { kind, players };
  }
  if (kind === "custom") {
    const players = parseCsv(fileTexts.custom || "").map((r) => ({
      rank: num(r.rank) ?? 0,
      name: r.name,
      osu_id: num(r.osu_id),
      points: num(r.points),
    }));
    return { kind, players };
  }
  if (kind === "qualifiers_multi") {
    const pools = (fileTexts.pools || [])
      .filter((p) => p && p.text && p.label)
      .map((p) => {
        const r = parseQualifiersStats(p.text);
        return { label: p.label, players: r.players, maps: r.maps };
      });
    const merged = {};
    for (const pool of pools) {
      for (const p of pool.players) {
        if (!merged[p.name]) merged[p.name] = { name: p.name, score: 0, maps: 0 };
        merged[p.name].score += p.score;
        merged[p.name].maps += p.maps || 0;
      }
    }
    const players = Object.values(merged)
      .map((p) => ({
        name: p.name,
        score: p.score,
        avg: p.maps ? Math.round(p.score / p.maps) : 0,
        maps: p.maps,
      }))
      .sort((a, b) => b.avg - a.avg)
      .map((p, i) => ({ ...p, rank: i + 1 }));
    return { kind, pools, players };
  }
  const overall = parseCsv(fileTexts.overall || "").map((r) => ({
    rank: num(r.rank) ?? 0,
    name: r.name,
    osu_id: num(r.osu_id),
    current: r.current || r.name,
    score: num(r.score) ?? 0,
  }));
  const skillsetScores = {};
  const skillsetKeys = [];
  parseCsv(fileTexts.skillsets || "").forEach((r) => {
    const k = r.skillset;
    if (!k) return;
    if (!skillsetKeys.includes(k)) skillsetKeys.push(k);
    (skillsetScores[k] = skillsetScores[k] || []).push({
      rank: num(r.rank) ?? 0,
      player: r.player,
      score: num(r.score),
    });
  });
  const skillsets = skillsetKeys.map((k) => ({
    key: k,
    label: k.charAt(0) + k.slice(1).toLowerCase(),
    short: k.slice(0, 4),
  }));
  const maps = {};
  parseCsv(fileTexts.maps || "").forEach((r) => {
    if (!r.map_key) return;
    (maps[r.map_key] = maps[r.map_key] || []).push({
      rank: num(r.rank) ?? 0,
      player: r.player,
      score: num(r.score),
    });
  });
  const mapMeta = parseCsv(fileTexts.mapmeta || "").map((r) => ({
    key: r.key,
    name: r.name,
    mult: r.mult || "1x",
    cat: r.cat || "OTHER",
  }));
  return { kind, overall, skillsets, skillsetScores, maps, mapMeta };
}

// ---- Recompute helpers (used by the score editor) ----

export function recomputeMap(map) {
  const players = (map.players || []).slice().sort((a, b) => (b.score || 0) - (a.score || 0));
  players.forEach((p, i) => { p.rank = i + 1; });
  map.players = players;
  return map;
}

// Re-seed a pool's aggregate `players` from its per-map scores, ranking by avg.
export function recomputePool(pool) {
  const maps = pool.maps || [];
  const profileByName = {};
  for (const p of (pool.players || [])) {
    if (p.name && !profileByName[p.name]) profileByName[p.name] = { osu_id: p.osu_id, avatar_url: p.avatar_url };
  }
  for (const m of maps) {
    for (const p of (m.players || [])) {
      if (p.name && !profileByName[p.name]) profileByName[p.name] = { osu_id: p.osu_id, avatar_url: p.avatar_url };
    }
    recomputeMap(m);
  }
  const totals = {};
  for (const m of maps) {
    for (const p of (m.players || [])) {
      if (!p.name) continue;
      if (!totals[p.name]) totals[p.name] = { name: p.name, score: 0, maps: 0, ...profileByName[p.name] };
      totals[p.name].score += Number(p.score) || 0;
      totals[p.name].maps += 1;
    }
  }
  const players = Object.values(totals)
    .map((p) => ({
      name: p.name,
      osu_id: p.osu_id,
      avatar_url: p.avatar_url,
      score: p.score,
      maps: p.maps,
      avg: p.maps ? Math.round(p.score / p.maps) : 0,
    }))
    .sort((a, b) => (b.avg || 0) - (a.avg || 0));
  players.forEach((p, i) => { p.rank = i + 1; });
  pool.players = players;
  return pool;
}

// Recompute every pool + the merged overall leaderboard for a qualifiers_multi husk.
export function recomputeAll(data) {
  if (!data) return data;
  const pools = data.pools || [];
  pools.forEach(recomputePool);
  const merged = {};
  for (const pool of pools) {
    for (const p of (pool.players || [])) {
      if (!merged[p.name]) merged[p.name] = { name: p.name, score: 0, maps: 0, osu_id: p.osu_id, avatar_url: p.avatar_url };
      merged[p.name].score += p.score;
      merged[p.name].maps += p.maps || 0;
    }
  }
  const players = Object.values(merged)
    .map((p) => ({
      name: p.name,
      osu_id: p.osu_id,
      avatar_url: p.avatar_url,
      score: p.score,
      maps: p.maps,
      avg: p.maps ? Math.round(p.score / p.maps) : 0,
    }))
    .sort((a, b) => (b.avg || 0) - (a.avg || 0));
  players.forEach((p, i) => { p.rank = i + 1; });
  data.players = players;
  return data;
}

export function poolPlayerNames(pool) {
  const set = new Set();
  for (const m of (pool.maps || [])) for (const p of (m.players || [])) if (p.name) set.add(p.name);
  return Array.from(set);
}

// Per-pool list of { map, name } for every player missing a score on that map.
export function findMissing(pool) {
  const all = poolPlayerNames(pool);
  const missing = [];
  for (const m of (pool.maps || [])) {
    const have = new Set((m.players || []).map((p) => p.name));
    for (const name of all) if (!have.has(name)) missing.push({ map: m, name });
  }
  return missing;
}

export function zeroFillMissing(pool) {
  const all = poolPlayerNames(pool);
  for (const m of (pool.maps || [])) {
    const have = new Set((m.players || []).map((p) => p.name));
    for (const name of all) if (!have.has(name)) m.players.push({ name, score: 0 });
  }
  recomputePool(pool);
}