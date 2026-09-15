// Cache only provider-verified identities; never store the bearer token.
export async function identityHash(token) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}

export async function readIdentity(svc, token) {
  if (!svc) return null;
  const rows = await svc.entities.OsuIdentityCache.filter({ token_hash: await identityHash(token) }, "-created_date", 1);
  return rows[0] || null;
}

export async function cacheIdentity(svc, token, profile, expiresAt, existing) {
  if (!svc || !profile?.id) return;
  const expiry = Date.parse(expiresAt || "");
  // Known OAuth expiry: no further /me polling during this token's lifetime.
  // Legacy tokens have unknown expiry, so only cache verification for 10 minutes.
  const until = Number.isFinite(expiry) ? Math.min(expiry, Date.now() + 86400000) : Date.now() + 600000;
  const data = {
    token_hash: await identityHash(token),
    profile: { id: profile.id, username: profile.username, avatar_url: profile.avatar_url, country_code: profile.country_code || profile.country?.code,
      statistics: profile.statistics || {}, playstyle: Array.isArray(profile.playstyle) ? profile.playstyle : [] },

    verified_until: new Date(until).toISOString(),
    ...(Number.isFinite(expiry) ? { token_expires_at: new Date(expiry).toISOString() } : {}),
  };
  const row = existing || await readIdentity(svc, token);
  if (row) await svc.entities.OsuIdentityCache.update(row.id, data);
  else await svc.entities.OsuIdentityCache.create(data);
}

export async function forgetIdentity(svc, token) {
  if (!svc || !token) return;
  let hash = await identityHash(token);
  // Mark revoked rather than deleting: an in-flight renewal cannot resurrect it.
  for (let i = 0; hash && i < 3; i++) {
    const [row] = await svc.entities.OsuIdentityCache.filter({ token_hash: hash }, "-created_date", 1);
    if (!row) break;
    await svc.entities.OsuIdentityCache.updateMany({ id: row.id }, { $set: {
      revoked: true, refresh_encrypted: "", rotation_encrypted: "", rotation_until: 0,
      token_expires_at: new Date(0).toISOString(), verified_until: new Date(0).toISOString(),
    } });
    const latest = await svc.entities.OsuIdentityCache.get(row.id);
    hash = latest.rotated_hash || null;
  }
}