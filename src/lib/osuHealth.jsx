// Global osu! API health. Polls the osu_api "health" action every 60s and on
// tab refocus; exposes `healthy` (null = still checking, true = up, false =
// down). Drives the site-wide "API instável" banner and the grayed-out
// profile/signup access in the navbar.
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";

const OsuHealthContext = createContext({
  healthy: null,
  lastChecked: null,
  check: async () => {},
});

export function OsuHealthProvider({ children }) {
  const [healthy, setHealthy] = useState(null);
  const [lastChecked, setLastChecked] = useState(null);
  const inFlight = useRef(false);

  const check = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const res = await base44.functions.invoke("osu_api", { action: "health" });
      setHealthy(!!res?.data?.ok);
    } catch (_) {
      setHealthy(false);
    } finally {
      setLastChecked(Date.now());
      inFlight.current = false;
    }
  };

  useEffect(() => {
    check();
    const id = setInterval(check, 60000);
    const onFocus = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, []);

  return (
    <OsuHealthContext.Provider value={{ healthy, lastChecked, check }}>
      {children}
    </OsuHealthContext.Provider>
  );
}

export const useOsuHealth = () => useContext(OsuHealthContext);