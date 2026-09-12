import { useEffect } from "react";
import { base44 } from "@/api/base44Client";

export default function useOsuSessionCheck(session, setSession, setLoginError) {
  const token = session?.access_token;
  useEffect(() => {
    if (!token) return;
    let cancelled = false, pending = false, timer, nextCheck = 0;
    const schedule = delay => {
      nextCheck = Date.now() + delay;
      clearTimeout(timer);
      timer = setTimeout(check, Math.min(delay, 2147483647));
    };
    const check = async () => {
      if (cancelled || pending) return;
      if (document.hidden) { schedule(60000); return; }
      pending = true;
      try {
        const { data } = await base44.functions.invoke("osu_auth", { action: "renew", access_token: token });
        if (cancelled) return;
        if (data.authenticated === false) {
          setSession(prev => prev?.access_token === token ? null : prev);
          setLoginError("Sua sessão osu! expirou ou foi revogada. Entre novamente.");
          return;
        }
        setSession(prev => prev?.access_token === token ? { ...prev,
          access_token: data.access_token || token, expires_at: data.expires_at || prev.expires_at,
          refresh_available: !!data.refresh_available,
        } : prev);
        const expiry = Date.parse(data.expires_at || "");
        const delay = Number.isFinite(expiry) ? expiry - Date.now() - (data.refresh_available ? 300000 : 0) : 600000;
        schedule(Math.max(1000, delay));
      } catch (error) {
        if (!cancelled) schedule(Math.max(30000, (Number(error?.response?.data?.retry_after) || 60) * 1000));
      } finally { pending = false; }
    };
    const onVisible = () => { if (!document.hidden && Date.now() >= nextCheck) check(); };
    check();
    document.addEventListener("visibilitychange", onVisible);
    return () => { cancelled = true; clearTimeout(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [token, setSession, setLoginError]);
}