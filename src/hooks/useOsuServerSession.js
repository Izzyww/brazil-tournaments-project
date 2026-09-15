import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

export default function useOsuServerSession(setError) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const generation = useRef(0), pending = useRef(false), identity = useRef(null), loggingOut = useRef(false);
  const queryClient = useQueryClient();
  const refresh = useCallback(async (action = "renew") => {
    if (pending.current || loggingOut.current) return;
    pending.current = true;
    const version = generation.current;
    try {
      const { data } = await base44.functions.invoke("osu_auth", { action });
      if (version !== generation.current) return;
      const next = data.authenticated === true ? data.session : null;
      if (identity.current !== next?.osu_user_id) queryClient.clear();
      identity.current = next?.osu_user_id;
      setSession(next);
    } catch (error) {
      if (version === generation.current) setError(error?.response?.data?.error || "Não foi possível verificar sua sessão. Tente novamente.");
    } finally { pending.current = false; if (version === generation.current) setLoading(false); }
  }, [queryClient, setError]);
  const logout = useCallback(async () => {
    loggingOut.current = true;
    generation.current += 1;
    try {
      await base44.functions.invoke("osu_auth", { action: "logout" });
      identity.current = null; setSession(null); queryClient.clear();
      window.location.assign("/");
    } catch { loggingOut.current = false; setError("Não foi possível encerrar a sessão no servidor. Tente novamente."); }
  }, [queryClient, setError]);
  useEffect(() => {
    refresh("whoami");
    const check = () => { if (!document.hidden) refresh(); };
    const interval = setInterval(check, 60000);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => { generation.current += 1; clearInterval(interval); window.removeEventListener("focus", check); document.removeEventListener("visibilitychange", check); };
  }, [refresh]);
  return { session, loading, logout };
}