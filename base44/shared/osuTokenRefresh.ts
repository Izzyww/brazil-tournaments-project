import { secrets } from "base44:runtime";
import { cacheIdentity, readIdentity, identityHash } from "./osuIdentityCache.ts";
import { sealCredential, openCredential } from "./osuCredentialVault.ts";
import { queuedOsuFetch, osuUnavailable } from "./osuTransport.ts";

export async function saveRefreshCredential(svc, token, refreshToken) {
  if (!refreshToken) return;
  const row = await readIdentity(svc, token);
  if (!row) throw new Error("Verified OAuth identity missing");
  await svc.entities.OsuIdentityCache.update(row.id, {
    refresh_encrypted: await sealCredential(refreshToken), refresh_lock: "", refresh_lock_until: 0,
  });
}

export async function renewOsuCredential(svc, token) {
  if (!token || typeof token !== "string" || token.length > 16384) return { authenticated: false };
  const row = await readIdentity(svc, token);
  if (!row) return null; // Legacy token: let the existing /me verifier handle it.
  if (row.revoked) return { authenticated: false };
  if (row.rotation_encrypted && row.rotation_until > Date.now()) return openCredential(row.rotation_encrypted);
  if (!row.refresh_encrypted) return null;
  const expiry = Date.parse(row.token_expires_at);
  const sessionDeadline = expiry + 30 * 24 * 60 * 60 * 1000;
  if (!Number.isFinite(expiry) || Date.now() > sessionDeadline) return { authenticated: false };
  if (expiry - Date.now() > 300000) return { authenticated: true, expires_at: row.token_expires_at, refresh_available: true };
  const owner = crypto.randomUUID();
  const claim = await svc.entities.OsuIdentityCache.updateMany(
    { id: row.id, revoked: { $ne: true }, refresh_lock_until: { $lte: Date.now() }, refresh_encrypted: row.refresh_encrypted },
    { $set: { refresh_lock: owner, refresh_lock_until: Date.now() + 45000 } }
  );
  if (claim.updated !== 1) throw osuUnavailable(2);
  try {
    const response = await queuedOsuFetch(svc, "https://osu.ppy.sh/oauth/token", {
      method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: secrets.get("OSU_CLIENT_ID"), client_secret: secrets.get("OSU_CLIENT_SECRET"),
        grant_type: "refresh_token", refresh_token: await openCredential(row.refresh_encrypted), scope: "identify" }).toString(),
    }, "osu-oauth");
    if (!response.ok) {
      const failure = await response.json().catch(() => ({}));
      if (failure.error === "invalid_grant" || failure.error === "invalid_token") {
        await svc.entities.OsuIdentityCache.updateMany({ id: row.id, refresh_lock: owner }, { $set: { refresh_encrypted: "" } });
        return { authenticated: expiry > Date.now(), expires_at: row.token_expires_at, refresh_available: false };
      }
      throw osuUnavailable();
    }
    const data = await response.json();
    if (!data.access_token || !data.refresh_token || !(Number(data.expires_in) > 0)) throw osuUnavailable();
    const expires_at = new Date(Date.now() + Number(data.expires_in) * 1000).toISOString();
    await cacheIdentity(svc, data.access_token, row.profile, expires_at);
    await saveRefreshCredential(svc, data.access_token, data.refresh_token);
    const result = { authenticated: true, access_token: data.access_token, expires_at, refresh_available: true };
    const rotation_until = Date.now() + 120000;
    const committed = await svc.entities.OsuIdentityCache.updateMany(
      { id: row.id, refresh_lock: owner, revoked: { $ne: true } },
      { $set: { refresh_encrypted: "", rotation_encrypted: await sealCredential(result), rotation_until,
        rotated_hash: await identityHash(data.access_token), token_expires_at: new Date(Math.min(expiry, rotation_until)).toISOString(),
        verified_until: new Date(Math.min(expiry, rotation_until)).toISOString() } }
    );
    if (committed.updated !== 1) {
      await svc.entities.OsuIdentityCache.deleteMany({ token_hash: await identityHash(data.access_token) });
      return { authenticated: false };
    }
    return result;
  } finally {
    await svc.entities.OsuIdentityCache.updateMany({ id: row.id, refresh_lock: owner }, { $set: { refresh_lock: "", refresh_lock_until: 0 } });
  }
}