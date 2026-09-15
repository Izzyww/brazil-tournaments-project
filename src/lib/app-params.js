import clearLegacyStorage from "@/components/navigation/clearLegacyStorage";
clearLegacyStorage();
// Runtime configuration stays in memory; browser-stored values are never read.
const params = new URLSearchParams(window.location.search);
const token = params.get("access_token") || null;
params.delete("access_token");
params.delete("clear_access_token");
window.history.replaceState({}, document.title, window.location.pathname + (params.size ? `?${params}` : "") + window.location.hash);
export const appParams = {
  appId: import.meta.env.VITE_BASE44_APP_ID || params.get("app_id"),
  token,
  fromUrl: window.location.href,
  functionsVersion: import.meta.env.VITE_BASE44_FUNCTIONS_VERSION || params.get("functions_version"),
  appBaseUrl: import.meta.env.VITE_BASE44_APP_BASE_URL || window.location.origin,
};