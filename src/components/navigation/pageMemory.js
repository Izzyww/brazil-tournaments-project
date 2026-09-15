const memory = new Map();
export function readMemory(key) { return memory.get(key) ?? null; }
export function writeMemory(key, value) {
  if (value == null) memory.delete(key);
  else memory.set(key, value);
}

export function safePage(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return null;
  const url = new URL(value, window.location.origin);
  if (url.origin !== window.location.origin || !/^\/(?:$|signup$|rosters$|history(?:\/[^/]+)?$|news$|tryouts$|results$|schedule(?:\/[^/]+)?$|mappool$|dans$|player\/[^/]+$|dans-math$|tryouts-math$|admin(?:\/tryouts\/[^/]+)?$|docs$)/.test(url.pathname)) return null;
  if (/(?:osu_login|osu_error|access_token|code)=/.test(url.search + url.hash)) return null;
  return url.pathname + url.search + url.hash;
}