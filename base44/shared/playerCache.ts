export function playerCacheRecord(profile) {
  const statistics = profile.statistics || {};
  return {
    osu_user_id: String(profile.id ?? profile.osu_user_id),
    username: profile.username || "",
    avatar_url: profile.avatar_url || "",
    cover_url: profile.cover_url || profile.cover?.url || "",
    country_code: profile.country_code || profile.country?.code || "",
    country_name: profile.country_name || profile.country?.name || "",
    location: profile.location || "",
    global_rank: statistics.global_rank ?? profile.global_rank ?? null,
    country_rank: statistics.country_rank ?? profile.country_rank ?? null,
    pp: statistics.pp ?? profile.pp ?? null,
    accuracy: statistics.hit_accuracy ?? profile.accuracy ?? null,
    play_count: statistics.play_count ?? profile.play_count ?? null,
    playtime: statistics.playtime ?? profile.playtime ?? 0,
    title: profile.title || "",
    title_url: profile.title_url || "",
    join_date: profile.join_date || null,
    playstyle: Array.isArray(profile.playstyle) ? profile.playstyle : [],
    is_online: !!profile.is_online,
    cached_at: new Date().toISOString(),
  };
}

export async function upsertPlayerCache(svc, profile) {
  const record = playerCacheRecord(profile);
  const rows = await svc.entities.PlayerCache.filter({ osu_user_id: record.osu_user_id }, "-updated_date", 1);
  if (rows?.[0]) return svc.entities.PlayerCache.update(rows[0].id, record);
  return svc.entities.PlayerCache.create(record);
}

export function playerCacheResponse(row) {
  return {
    id: String(row.osu_user_id),
    username: row.username,
    avatar_url: row.avatar_url,
    cover_url: row.cover_url,
    country_code: row.country_code,
    country_name: row.country_name,
    location: row.location || "",
    title: row.title || "",
    title_url: row.title_url || "",
    join_date: row.join_date,
    playstyle: row.playstyle || [],
    is_online: !!row.is_online,
    cached_at: row.cached_at,
    statistics: {
      global_rank: row.global_rank ?? null,
      country_rank: row.country_rank ?? null,
      pp: row.pp ?? 0,
      hit_accuracy: row.accuracy ?? 0,
      play_count: row.play_count ?? 0,
      playtime: row.playtime ?? 0,
    },
  };
}