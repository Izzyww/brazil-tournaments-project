export const OSU_APP_ORIGINS = ["https://osubraziltournaments.base44.app", "https://osubraziltournaments.site"];

// Browser mutations must come from this app, with a non-simple JSON request.
export function assertBrowserRequest(req) {
  const origin = req.headers.get("Origin");
  const allowed = [new URL(req.url).origin, ...OSU_APP_ORIGINS];
  if (req.method !== "POST" || !req.headers.get("Content-Type")?.toLowerCase().startsWith("application/json") || (origin && !allowed.includes(origin)) || req.headers.get("Sec-Fetch-Site") === "cross-site") {
    throw Object.assign(new Error("Origem da solicitação não permitida."), { status: 403 });
  }
}

export function safeReturnPath(value) {
  if (typeof value !== "string" || value.length > 2048 || !value.startsWith("/") || value.startsWith("//") || /[\\\r\n]/.test(value)) return "/";
  const url = new URL(value, "https://osubraziltournaments.base44.app");
  if (url.origin !== "https://osubraziltournaments.base44.app") return "/";
  for (const key of ["access_token", "code", "state", "osu_login", "osu_error"]) url.searchParams.delete(key);
  return url.pathname + url.search;
}