import { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";

// Reports this visitor as "online" to the site_presence backend every 60s
// (and immediately on mount / tab refocus). Drives the "Online agora" count
// on the status page. No-op when not logged in.
export default function useSitePresence() {
  const { session } = useOsuAuth();
  const uid = session?.osu_user_id;

  useEffect(() => {
    if (!uid) return;
    let pending = false;
    const ping = async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        await base44.functions.invoke("site_presence", { access_token: session.access_token });
      } catch {
        // Presence is best-effort and never changes login state.
      } finally { pending = false; }
    };
    ping();
    const t = setInterval(ping, 60000);
    const onVis = () => {
      if (!document.hidden) ping();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [uid, session?.access_token]);
}