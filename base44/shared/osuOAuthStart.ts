import { sealCredential } from "./osuCredentialVault.ts";
import { OSU_APP_ORIGINS, safeReturnPath } from "./osuBrowserRequest.ts";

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

// Establish the HttpOnly cookie in a first-party navigation, on the same
// origin as the callback. The random state is generated here, never supplied
// by the navigation URL, so a shared start link cannot choose another login's state.
export async function startOsuLogin(req, url, clientId) {
  const origin = url.searchParams.get("app_origin");
  if (!OSU_APP_ORIGINS.includes(origin) || req.headers.get("Sec-Fetch-Site") === "cross-site" ||
      (OSU_APP_ORIGINS.includes(url.origin) && url.origin !== origin)) {
    throw Object.assign(new Error("Inicie o login pelo botão Entrar com osu! no site."), { status: 403 });
  }
  const nonce = crypto.randomUUID();
  const mode = url.searchParams.get("mode") === "signup" ? "signup" : "login";
  const redirectUri = origin + "/functions/osu_auth";
  const saved = await sealCredential({ purpose: "osu-oauth-state:v2", nonce, mode,
    redirect_uri: redirectUri, location: safeReturnPath(url.searchParams.get("return_to")),
    expires: Date.now() + 600000 });
  const authUrl = "https://osu.ppy.sh/oauth/authorize?" + new URLSearchParams({
    client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: "identify", state: nonce,
  });
  return new Response(null, { status: 302, headers: {
    Location: authUrl,
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "Set-Cookie": `${RETURN_COOKIE}=${encodeURIComponent(saved)}; Max-Age=600; Path=/; HttpOnly; Secure; SameSite=Lax`,
  } });
}