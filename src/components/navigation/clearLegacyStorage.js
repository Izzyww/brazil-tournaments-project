// Removal only: never deserialize or authenticate from obsolete browser data.
export default function clearLegacyStorage() {
  for (const name of ["localStorage", "sessionStorage"]) {
    try {
      const storage = window[name];
      const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index));
      for (const key of keys) if (key?.startsWith("browc-") || key === "base44_access_token" || key === "token") storage.removeItem(key);
    } catch { /* Storage may be blocked by the browser. */ }
  }
}