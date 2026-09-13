import { DEFAULT_SKILLSETS } from "@/lib/poolDefaults";

const normalize = value => String(value || "").trim().toUpperCase();
const validNumber = value => value != null && value !== "" && Number.isFinite(Number(value));
const chartScore = (score, mod) => {
  const mods = new Set(normalize(mod).match(/[A-Z]{2}/g) || []);
  const multiplier = (mods.has("DT") || mods.has("NC") ? 1.12 : 1) * (mods.has("HD") ? 1.06 : 1) * (mods.has("HR") ? 1.06 : 1);
  return Math.min(1000000, Math.max(0, Number(score) / multiplier));
};

// One best enabled score per distinct beatmap, across all published Dans.
// The average and star rating always describe the same selected plays.
export function computeSkillMetrics(pools = [], maps = {}, scores = [], progress = []) {
  const completed = new Set(progress.flatMap(dan => dan.skillsets.filter(skill => skill.done).map(skill => normalize(skill.skillset))));
  const groups = new Map(DEFAULT_SKILLSETS.map(s => [s.id, { id: s.id, plays: new Map(), hasPool: false }]));
  const ensure = value => {
    const id = normalize(value);
    if (id && !groups.has(id)) groups.set(id, { id, plays: new Map(), hasPool: false });
    return groups.get(id);
  };
  const mapIndex = new Map();
  for (const pool of pools) {
    for (const skill of pool.config?.skillsets || []) ensure(skill.id);
    const group = ensure(pool.dan_skillset);
    if (!group) continue;
    group.hasPool = true;
    for (const map of maps[pool.id] || []) {
      if (map.slot) mapIndex.set(map.id, { map, pool, group });
    }
  }
  for (const score of scores) {
    if (score.enabled === false || !validNumber(score.score) || Number(score.score) < 0) continue;
    const item = mapIndex.get(score.pool_map_id);
    if (!item || score.mappool_id !== item.pool.id || score.dan_id !== item.pool.dan_id) continue;
    const key = String(item.map.beatmap_id || item.map.id);
    const previous = item.group.plays.get(key);
    const normalizedScore = chartScore(score.score, item.map.mod);
    if (!previous || normalizedScore > previous.score) {
      const map = item.map;
      const rawSr = map.modded_sr ?? map.modded_attrs?.sr ?? ((!map.mod || map.mod === "NM") ? map.base_sr : null);
      item.group.plays.set(key, { score: normalizedScore, sr: validNumber(rawSr) && Number(rawSr) > 0 ? Number(rawSr) : null });
    }
  }
  return [...groups.values()].map(({ id, plays, hasPool }) => {
    const values = [...plays.values()], count = values.length;
    const available = count >= 10;
    const average = count ? values.reduce((sum, p) => sum + p.score, 0) / count : 0;
    const starRating = count && values.every(p => p.sr != null) ? values.reduce((sum, p) => sum + p.sr, 0) / count : null;
    return { id, count, available, average, starRating,
      reason: !hasPool ? "Sem Dan disponível" : !count ? "Nenhum mapa jogado" : `${count}/10 mapas jogados` };
  }).sort((a, b) => Number(completed.has(b.id)) - Number(completed.has(a.id)));
}