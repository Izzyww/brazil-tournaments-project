import { OSU_APP_ORIGINS } from "./osuBrowserRequest.ts";

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

// Commit a document on the callback origin before posting. Neither the osu!
// access token nor the HttpOnly cookie is exposed to the page or its script.
export function oauthFormPage(action, values, cookie = null) {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const fields = Object.entries({ action, ...values }).map(([name, value]) =>
    `<input type="hidden" name="${escapeHtml(name)}" value="${escapeHtml(value)}">`).join("");
  const headers = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    // no-referrer makes navigation form POSTs send Origin: null in browsers.
    // Send only the origin (never the callback's code/state query parameters).
    "Referrer-Policy": "strict-origin",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
  });
  if (cookie) headers.set("Set-Cookie", cookie);
  return new Response(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Confirmando login</title><style nonce="${nonce}">body{font-family:system-ui,sans-serif;margin:0;min-height:100svh;display:grid;place-items:center}main{text-align:center;padding:24px}</style></head><body><main><p role="status">Confirmando login…</p><form method="post" action="/functions/osu_auth">${fields}<button type="submit">Continuar</button></form></main><script nonce="${nonce}">document.forms[0].requestSubmit();</script></body></html>`, { headers });
}

export function assertOAuthFormRequest(req) {
  const origin = req.headers.get("Origin");
  const requestOrigin = new URL(req.url).origin;
  const site = req.headers.get("Sec-Fetch-Site");
  if (req.method !== "POST" || !OSU_APP_ORIGINS.includes(origin) ||
      (site && site !== "same-origin") ||
      (OSU_APP_ORIGINS.includes(requestOrigin) && requestOrigin !== origin)) {
    throw Object.assign(new Error("Confirmação de login recebida de uma origem não permitida."), { status: 403 });
  }
}