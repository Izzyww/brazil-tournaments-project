import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { PLAYER_ALIASES } from "@/lib/owcEditions";
import useOsuSessionCheck from "@/hooks/useOsuSessionCheck";
import { useNavigate } from "react-router-dom";
import useRememberedPage from "@/components/navigation/useRememberedPage";
import { saveLoginReturn, consumeLoginReturn } from "@/components/navigation/pageMemory";
import { GUEST_SESSION, IS_PREVIEW } from "@/lib/guestPreview";

const OsuAuthContext = createContext(null);
const KEY = "browc-osu-session";

function sanitizedSession(session) {
  if (!session) return null;
  const { access_token, expires_at, refresh_available, ...safe } = session;
  return safe;
}

function readStoredSession() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || "null");
    const safe = sanitizedSession(stored);
    if (safe && JSON.stringify(safe) !== JSON.stringify(stored)) {
      localStorage.setItem(KEY, JSON.stringify(safe));
    }
    return safe;
  } catch {
    localStorage.removeItem(KEY);
    return null;
  }
}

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

// Maps the osu_auth login payload to browser UI state. Authentication stays
// exclusively in the HttpOnly cookie; localStorage receives only the sanitized
// profile and role snapshot through setSession.
export function sessionFromLoginPayload(payload) {
  const { profile, isAdmin, roles, isStaff, expires_at, refresh_available } = payload;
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
    expires_at,
    refresh_available: !!refresh_available,
  };
}

export function OsuAuthProvider({ children }) {
  const navigate = useNavigate();
  useRememberedPage();
  const [session, setSessionState] = useState(readStoredSession);
  // Roles confirmed by the server for the current osu! login (stored session flags are only a UI hint).
  const [verifiedRoles, setVerifiedRoles] = useState(null);
  // Base44 preview only: with nobody logged in, a predefined guest profile keeps the preview off the login gate.
  const isGuest = !session && IS_PREVIEW;

  const setSession = useCallback((s) => {
    setSessionState((prev) => {
      const next = typeof s === "function" ? s(prev) : s;
      const safe = sanitizedSession(next);
      if (safe) localStorage.setItem(KEY, JSON.stringify(safe));
      else localStorage.removeItem(KEY);
      return next;
    });
  }, []);

  // Keep token rotations and logout consistent across open tabs.
  useEffect(() => {
    const sync = event => {
      if (event.key !== KEY) return;
      try {
        const stored = JSON.parse(event.newValue || "null");
        const safe = sanitizedSession(stored);
        setSessionState(safe);
        if (safe && JSON.stringify(safe) !== JSON.stringify(stored)) {
          localStorage.setItem(KEY, JSON.stringify(safe));
        }
      } catch { /* ignore malformed storage */ }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  // Wipe the local profile copy and ask the backend to drop the session cookie.
  const logout = useCallback(() => {
    setSession(null);
    base44.functions.invoke("osu_auth", { action: "logout" }).catch(() => {});
  }, [setSession]);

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

  // Refresh display flags from the credential-verified cookie identity.
  // These flags are cosmetic; administrative routes independently verify access.
  useEffect(() => {
    const osuUserId = session?.osu_user_id;
    setVerifiedRoles(null);
    if (!osuUserId) return;
    let cancelled = false;
    base44.functions
      .invoke("admin_api", { action: "lookupRoles" })
      .then(({ data }) => {
        if (cancelled) return;
        setVerifiedRoles({ osuUserId, roles: data.roles || [] });
        setSession(prev => prev?.osu_user_id === osuUserId ? {
          ...prev, roles: data.roles || [], isAdmin: !!data.isAdmin, isStaff: !!data.isStaff,
        } : prev);
      })
      .catch(() => {
        if (cancelled) return;
        setVerifiedRoles({ osuUserId, roles: [] });
        setSession(prev => prev?.osu_user_id === osuUserId ? {
          ...prev, roles: [], isAdmin: false, isStaff: false,
        } : prev);
      });
    return () => { cancelled = true; };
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
      value={{
        session: isGuest ? GUEST_SESSION : session,
        isGuest,
        verifiedRoles,
        setSession, logout, beginOsu, lastLogin, loginError, clearLoginError,
      }}
    >
      {children}
    </OsuAuthContext.Provider>
  );
}

export function useOsuAuth() {
  return useContext(OsuAuthContext);
}