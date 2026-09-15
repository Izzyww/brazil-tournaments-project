export function readMemory(storage, key) {
  try { return window[storage].getItem(key); } catch { return null; }
}

export function writeMemory(storage, key, value) {
  try {
    if (value == null) window[storage].removeItem(key);
    else window[storage].setItem(key, value);
  } catch { /* Navigation still works when browser storage is disabled. */ }
}

export function safePage(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return null;
  const url = new URL(value, window.location.origin);
  if (url.origin !== window.location.origin || !/^\/(?:$|signup$|rosters$|history(?:\/[^/]+)?$|news$|tryouts$|results$|schedule(?:\/[^/]+)?$|mappool$|dans$|player\/[^/]+$|dans-math$|tryouts-math$|admin(?:\/tryouts\/[^/]+)?$|docs$)/.test(url.pathname)) return null;
  if (/(?:osu_login|osu_error|access_token|code)=/.test(url.search + url.hash)) return null;
  return url.pathname + url.search + url.hash;
}

const LOGIN_RETURN = "browc-login-return";
export function saveLoginReturn(path) {
  writeMemory("sessionStorage", LOGIN_RETURN, safePage(path));
}
export function consumeLoginReturn() {
  const path = safePage(readMemory("sessionStorage", LOGIN_RETURN));
  writeMemory("sessionStorage", LOGIN_RETURN, null);
  return path;
}