import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { base44 } from "@/api/base44Client";

const SiteSettingsContext = createContext({ tryoutsClosed: false, loading: true, refresh: () => {} });

export function SiteSettingsProvider({ children }) {
  const [tryoutsClosed, setTryoutsClosed] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const d = await base44.entities.SiteSettings.list("-created_date", 1);
      const row = Array.isArray(d) ? d[0] : d?.items?.[0];
      setTryoutsClosed(!!row?.tryouts_closed);
    } catch {
      // If public read fails, default to open so registration is never blocked by an error.
      setTryoutsClosed(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <SiteSettingsContext.Provider value={{ tryoutsClosed, loading, refresh }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export const useSiteSettings = () => useContext(SiteSettingsContext);