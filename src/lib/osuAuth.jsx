import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { PLAYER_ALIASES } from "@/lib/owcEditions";
import useOsuSessionCheck from "@/hooks/useOsuSessionCheck";
import { useNavigate } from "react-router-dom";
import useRememberedPage from "@/components/navigation/useRememberedPage";
import { saveLoginReturn, consumeLoginReturn } from "@/components/navigation/pageMemory";

const OsuAuthContext = createContext(null);
const KEY = "browc-osu-session";

// Module-level cache of roster usernames so we only fetch once per session.
let _rosterUsernames = null;
async function loadRosterUsernames() {
  if (_rosterUsernames) return _rosterUsernames;
  try {
    const data = await base44.entities.RosterPlayer.list("-year", 500);
    const list = Array.isArray(data) ? data : data?.items || [];
    _rosterUsernames = new Set(list.map((p) => (p.username || "").toLowerCase()));
    return _rosterUsernames;
  } catch {
    _rosterUsernames = new Set();
    return _rosterUsernames;
  }
}

// A logged-in user is a former OWC player if their current username appears in
// any historical roster, or is a known OWC identity in the alias map (covers
// renamed players we've mapped), or their osu! user id matches a mapped alias.
function computeIsOwcPlayer(username, osuUserId, rosterSet) {
  const u = (username || "").toLowerCase();
  if (!u) return false;
  if (rosterSet.has(u)) return true;
  if (PLAYER_ALIASES[u]) return true;
  if (osuUserId) {
    for (const v of Object.values(PLAYER_ALIASES)) {
      if (v.user_id && String(v.user_id) === String(osuUserId)) return true;
    }
  }
  return false;
}

// Maps an osu_auth login payload (profile + roles + token) to the session
// object stored in localStorage. The login callback also sets an HttpOnly
// cookie with the same token; the backend prefers that cookie and only falls
// back to this copy when the cookie can't reach it (e.g. the app is served
// from a different host than the OAuth callback).
export function sessionFromLoginPayload(payload) {
  const { profile, isAdmin, roles, isStaff, access_token, expires_at, refresh_available } = payload;
  return {
    osu_user_id: profile.osu_user_id,
    username: profile.username,
    avatar_url: profile.avatar_url,
    global_rank: profile.global_rank,
    country_rank: profile.country_rank,
    pp: profile.pp,
    accuracy: profile.accuracy,
    play_count: profile.play_count,
    country_code: profile.country_code,
    playstyle: profile.playstyle,
    isAdmin,
    roles: roles || (isAdmin ? ["admin"] : []),
    isStaff: isStaff ?? isAdmin,
    access_token,
    expires_at,
    refresh_available: !!refresh_available,
  };
}

export function OsuAuthProvider({ children }) {
  const navigate = useNavigate();
  useRememberedPage();
  const [session, setSessionState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "null");
    } catch {
      return null;
    }
  });

  const setSession = useCallback((s) => {
    setSessionState((prev) => {
      const next = typeof s === "function" ? s(prev) : s;
      if (next) localStorage.setItem(KEY, JSON.stringify(next));
      else localStorage.removeItem(KEY);
      return next;
    });
  }, []);

  // Keep token rotations and logout consistent across open tabs.
  useEffect(() => {
    const sync = event => {
      if (event.key !== KEY) return;
      try { setSessionState(JSON.parse(event.newValue || "null")); } catch { /* ignore malformed storage */ }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  // Wipe the local profile copy and ask the backend to drop the session cookie.
  const logout = useCallback(() => {
    const access_token = session?.access_token;
    setSession(null);
    base44.functions.invoke("osu_auth", { action: "logout", access_token }).catch(() => {});
  }, [setSession, session?.access_token]);

  const [lastLogin, setLastLogin] = useState(null);
  const [loginError, setLoginError] = useState("");
  const clearLoginError = useCallback(() => setLoginError(""), []);
  useOsuSessionCheck(session, setSession, setLoginError);

  // The osu_auth backend callback redirects back with the login payload (or
  // an error) in the URL fragment — that's a full page load, so consume it
  // once on mount. The fragment never reaches a server or log.
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    const params = new URLSearchParams(hash.slice(1));
    const loginRaw = params.get("osu_login");
    const errorRaw = params.get("osu_error");
    if (!loginRaw && !errorRaw) return;
    params.delete("osu_login");
    params.delete("osu_error");
    const rest = params.toString();
    const returnTo = consumeLoginReturn();
    navigate(returnTo || (window.location.pathname + window.location.search + (rest ? `#${rest}` : "")), { replace: true });
    if (errorRaw) {
      setLoginError(errorRaw);
      return;
    }
    try {
      const payload = JSON.parse(loginRaw);
      if (payload?.profile?.osu_user_id) {
        setSession(sessionFromLoginPayload(payload));
        setLastLogin(payload);
      }
    } catch {
      /* malformed handoff — ignore */
    }
  }, [setSession, navigate]);

  const beginOsu = useCallback(async (mode) => {
    const returnTo = window.location.pathname + window.location.search + window.location.hash;
    const redirect_uri = window.location.origin + "/functions/osu_auth";
    const res = await base44.functions.invoke("osu_auth", {
      action: "authorize",
      redirect_uri,
      state: mode,
    });
    // Temp 10-min cookie: the backend callback reads it to know where to send
    // the user back to and which redirect_uri the code was issued for. It is
    // cleared server-side on use and self-expires.
    saveLoginReturn(returnTo);
    document.cookie =
      "osu_return_to=" +
      encodeURIComponent(
        JSON.stringify({ location: returnTo, redirect_uri })
      ) +
      "; Max-Age=600; Path=/; SameSite=Lax; Secure";
    window.location.href = res.data.authUrl;
  }, []);

  // Refresh staff roles on load so a newly-promoted non-Brazilian staff member
  // is recognized without logging out and back in. The osu_user_id was
  // verified at login (by osu_auth), so a service-role AdminUser lookup is
  // safe — this never hits osu! and can't be forged by a client-side flag.
  const rolesRefreshed = useRef(false);
  useEffect(() => {
    if (rolesRefreshed.current) return;
    if (!session?.osu_user_id) return;
    rolesRefreshed.current = true;
    let cancelled = false;
    base44.functions
      .invoke("admin_api", { action: "lookupRoles", osu_user_id: String(session.osu_user_id) })
      .then((res) => {
        if (cancelled) return;
        const d = res.data || {};
        setSession((prev) =>
          prev
            ? {
                ...prev,
                roles: d.roles || [],
                isAdmin: !!d.isAdmin,
                isStaff: !!d.isStaff,
              }
            : prev
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [session?.osu_user_id, setSession]);

  // Enrich the session with isOwcPlayer and alreadyRegistered once a user is logged in.
  useEffect(() => {
    if (!session?.username || session.isOwcPlayer !== undefined) return;
    let cancelled = false;
    Promise.all([
      loadRosterUsernames(),
      session.osu_user_id
        ? base44.entities.TryoutSignup
            .filter({ osu_user_id: String(session.osu_user_id) }, "-created_date", 5)
            .then((d) => (Array.isArray(d) ? d : d?.items || []))
            .catch(() => [])
        : [],
    ]).then(([rosterSet, signups]) => {
      if (cancelled) return;
      const isOwcPlayer = computeIsOwcPlayer(
        session.username,
        session.osu_user_id,
        rosterSet
      );
      const alreadyRegistered = signups.length > 0;
      setSession({ ...session, isOwcPlayer, alreadyRegistered });
    });
    return () => {
      cancelled = true;
    };
  }, [session, setSession]);

  return (
    <OsuAuthContext.Provider
      value={{ session, setSession, logout, beginOsu, lastLogin, loginError, clearLoginError }}
    >
      {children}
    </OsuAuthContext.Provider>
  );
}

export function useOsuAuth() {
  return useContext(OsuAuthContext);
}