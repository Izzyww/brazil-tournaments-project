import { secrets } from "base44:runtime";
import { createClientFromRequest } from "npm:@base44/sdk@0.8.40";
import { OSU_APP_ORIGINS, safeReturnPath } from "./osuBrowserRequest.ts";

// Kept only to clear the cookie left by retired login flows on old sessions.
export const RETURN_COOKIE = "__Host-osu_oauth_return";

export function osuLoginStartUrl(origin, mode, returnTo) {
  if (!OSU_APP_ORIGINS.includes(origin)) throw Object.assign(new Error("Origem da solicitação não permitida."), { status: 403 });
  const url = new URL("/functions/osu_auth", origin);
  url.searchParams.set("action", "start");
  url.searchParams.set("app_origin", origin);
  url.searchParams.set("mode", mode === "signup" ? "signup" : "login");
  url.searchParams.set("return_to", safeReturnPath(returnTo));
  return url.toString();
}

// Start the osu! OAuth flow with a server-side pending state record, then
// send the browser straight to osu! with the nonce as the state parameter.
// The browser only carries the echoed state — no cookie transport is
// required during the flow, so mobile browsers that drop the state cookie
// between navigation hops can no longer break the login.
export async function startOsuLogin(req, url) {
  const origin = url.searchParams.get("app_origin");
  if (!OSU_APP_ORIGINS.includes(origin) || req.headers.get("Sec-Fetch-Site") === "cross-site" ||
      (OSU_APP_ORIGINS.includes(url.origin) && url.origin !== origin)) {
    throw Object.assign(new Error("Inicie o login pelo botão Entrar com osu! no site."), { status: 403 });
  }
  const nonce = crypto.randomUUID();
  const mode = url.searchParams.get("mode") === "signup" ? "signup" : "login";
  const redirectUri = origin + "/functions/osu_auth";
  const svc = createClientFromRequest(req).asServiceRole;
  // Pending logins live for minutes; drop records expired over an hour ago.
  try { await svc.entities.OsuAuthState.deleteMany({ expires_at: { $lt: Date.now() - 3600000 } }); } catch { /* non-fatal */ }
  await svc.entities.OsuAuthState.create({
    nonce,
    mode,
    redirect_uri: redirectUri,
    location: safeReturnPath(url.searchParams.get("return_to")),
    used: false,
    expires_at: Date.now() + 600000,
  });
  // Cookie transport probes: the callback will echo back whichever of these
  // the browser actually stored, revealing where the session cookie is lost.
  const headers = new Headers({
    Location: "https://osu.ppy.sh/oauth/authorize?" + new URLSearchParams({
      client_id: secrets.get("OSU_CLIENT_ID"),
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "identify",
      state: nonce,
    }),
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
  });
  headers.append("Set-Cookie", "__Host-osu_p1=ok; Max-Age=300; Path=/; HttpOnly; Secure; SameSite=Lax");
  headers.append("Set-Cookie", "__Host-osu_p2=" + "x".repeat(1600) + "; Max-Age=300; Path=/; HttpOnly; Secure; SameSite=Lax");
  headers.append("Set-Cookie", "osu_p3=ok; Max-Age=300; Path=/; Secure; SameSite=Lax");
  return new Response(null, { status: 302, headers });
}