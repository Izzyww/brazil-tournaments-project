import { createContext, useContext, useState, useCallback, useEffect, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import useOsuServerSession from "@/hooks/useOsuServerSession";

const OsuAuthContext = createContext(null);
export function OsuAuthProvider({ children }) {
  const [loginError, setLoginError] = useState("");
  const [completion, setCompletion] = useState(null);
  // Server logins rely on cookies; browsers that block them can never sign in.
  const [cookieBlocked, setCookieBlocked] = useState(false);
  useEffect(() => {
    try {
      document.cookie = "osu_js_probe=ok; Max-Age=60; Path=/; Secure; SameSite=Lax";
      setCookieBlocked(!document.cookie.split(";").some((c) => c.trim().startsWith("osu_js_probe=")));
    } catch {
      setCookieBlocked(true);
    }
  }, []);
  const { session, loading, logout } = useOsuServerSession(setLoginError);
  const clearLoginError = useCallback(() => setLoginError(""), []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    if (!params.has("osu_complete") && !params.has("osu_error") && !params.has("osu_login")) return;
    setCompletion(params.get("osu_complete"));
    if (params.has("osu_error")) setLoginError(params.get("osu_error"));
    // Legacy profile/token fragments are discarded, never trusted or parsed.
    window.history.replaceState({}, "", window.location.pathname + window.location.search);
  }, []);
  const beginOsu = useCallback(async (mode) => {
    setLoginError("");
    try {
      const { data } = await base44.functions.invoke("osu_auth", {
        action: "authorize", state: mode,
        redirect_uri: window.location.origin + "/functions/osu_auth",
        return_to: window.location.pathname + window.location.search,
      });
      window.location.assign(data.authUrl);
    } catch (error) {
      setLoginError(error?.response?.data?.error || "Não foi possível iniciar o login no osu!.");
      throw error;
    }
  }, []);
  // Display state only; permissions and mutations are always checked server-side.
  const lastLogin = useMemo(() => completion === "signup" && session?.signup ? { state: "signup", signup: session.signup } : null, [completion, session?.osu_user_id]);
  return <OsuAuthContext.Provider value={{ session, loading, logout, beginOsu, lastLogin, loginError, clearLoginError, cookieBlocked }}>{children}</OsuAuthContext.Provider>;
}
export function useOsuAuth() { return useContext(OsuAuthContext); }