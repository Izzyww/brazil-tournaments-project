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
    const ping = () =>
      base44.functions
        .invoke("site_presence", {
          osu_user_id: uid,
          username: session.username,
          avatar_url: session.avatar_url,
        })
        .catch(() => {});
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
  }, [uid, session?.username, session?.avatar_url]);
}