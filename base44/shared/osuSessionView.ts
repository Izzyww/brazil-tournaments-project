import { resolveRoles } from "./staff.ts";

// Display data only. Every protected operation verifies identity/roles again.
export async function osuSessionView(svc, profile, cached) {
  const roles = await resolveRoles(profile, svc);
  const signups = await svc.entities.TryoutSignup.filter({ osu_user_id: String(profile.id) }, "-created_date", 1);
  const stats = profile.statistics || {};
  const signup = signups[0] || null;
  return {
    osu_user_id: String(profile.id), username: profile.username, avatar_url: profile.avatar_url,
    country_code: profile.country_code || profile.country?.code || null,
    global_rank: stats.global_rank ?? signup?.global_rank ?? null, country_rank: stats.country_rank ?? signup?.country_rank ?? null,
    pp: stats.pp ?? signup?.pp ?? null, accuracy: stats.hit_accuracy ?? signup?.accuracy ?? null,
    play_count: stats.play_count ?? signup?.play_count ?? null, playstyle: profile.playstyle || [],
    roles, isAdmin: roles.includes("admin"), isStaff: roles.length > 0,
    alreadyRegistered: !!signup, expires_at: cached?.token_expires_at || null,
    refresh_available: !!cached?.refresh_encrypted,
    signup: signup ? { username: signup.username, avatar_url: signup.avatar_url, country_code: signup.country_code,
      global_rank: signup.global_rank, country_rank: signup.country_rank, pp: signup.pp } : null,
  };
}