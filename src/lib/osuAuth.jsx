import { createContext, useContext, useState, useCallback } from "react";
import { base44 } from "@/api/base44Client";

const OsuAuthContext = createContext(null);
const KEY = "browc-osu-session";

export function OsuAuthProvider({ children }) {
  const [session, setSessionState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "null");
    } catch {
      return null;
    }
  });

  const setSession = useCallback((s) => {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
    setSessionState(s);
  }, []);

  const logout = useCallback(() => setSession(null), [setSession]);

  const beginOsu = useCallback(async (mode) => {
    const redirect_uri = window.location.origin + "/signup";
    const res = await base44.functions.invoke("osu_auth", {
      action: "authorize",
      redirect_uri,
      state: mode,
    });
    window.location.href = res.data.authUrl;
  }, []);

  return (
    <OsuAuthContext.Provider value={{ session, setSession, logout, beginOsu }}>
      {children}
    </OsuAuthContext.Provider>
  );
}

export function useOsuAuth() {
  return useContext(OsuAuthContext);
}