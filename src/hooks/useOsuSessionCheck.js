import { useEffect } from "react";
import { base44 } from "@/api/base44Client";

export default function useOsuSessionCheck(session, setSession, setLoginError) {
  const token = session?.access_token;
  const expiresAt = session?.expires_at;
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    base44.functions.invoke("osu_auth", { action: "whoami", access_token: token })
      .then(({ data }) => {
        if (cancelled) return;
        if (data.authenticated === false) {
          setSession(prev => prev?.access_token === token ? null : prev);
          setLoginError("Sua sessão osu! expirou ou foi revogada. Entre novamente.");
        } else if (data.expires_at) {
          setSession(prev => prev?.access_token === token ? { ...prev, expires_at: data.expires_at } : prev);
        }
      })
      // An outage does not erase a user's saved login.
      .catch(() => {});
    return () => { cancelled = true; };
  }, [token, setSession, setLoginError]);

  useEffect(() => {
    const expiry = Date.parse(expiresAt || "");
    if (!token || !Number.isFinite(expiry)) return;
    const check = () => {
      if (Date.now() < expiry) return;
      setSession(prev => prev?.access_token === token ? null : prev);
      setLoginError("Sua sessão osu! expirou. Entre novamente.");
    };
    check();
    const timer = setTimeout(check, Math.min(Math.max(0, expiry - Date.now()), 2147483647));
    document.addEventListener("visibilitychange", check);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", check); };
  }, [token, expiresAt, setSession, setLoginError]);
}