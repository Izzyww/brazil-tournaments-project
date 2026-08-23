import { useEffect, useRef, useState } from "react";

// Real-time admin presence. Each staff member on the admin console heartbeats
// their own presence record (carrying the current "activity" — the admin tab
// they're viewing) every HEARTBEAT_MS; the upsert response includes everyone
// else currently active (last_seen within ~60s), so the heartbeat doubles as a
// poll. On unmount we remove our record so others see us leave promptly.
const HEARTBEAT_MS = 10000;

export default function useAdminPresence(api, session, activity) {
  const [present, setPresent] = useState([]);
  const [loading, setLoading] = useState(true);
  const activityRef = useRef(activity);
  const apiRef = useRef(api);

  useEffect(() => { activityRef.current = activity; }, [activity]);
  useEffect(() => { apiRef.current = api; }, [api]);

  // Mount: start heartbeating. Re-runs only when the signed-in user changes.
  useEffect(() => {
    if (!session?.osu_user_id) return;
    let stopped = false;

    const upsert = async () => {
      try {
        const res = await apiRef.current("presenceUpsert", { activity: activityRef.current });
        if (stopped) return;
        const body = res?.data || res;
        if (Array.isArray(body?.present)) {
          setPresent(body.present.map((p) => ({
            ...p,
            isMe: String(p.osu_user_id) === String(session.osu_user_id),
          })));
        }
        setLoading(false);
      } catch {
        if (!stopped) setLoading(false);
      }
    };

    upsert();
    const hb = setInterval(upsert, HEARTBEAT_MS);
    return () => {
      stopped = true;
      clearInterval(hb);
      apiRef.current("presenceLeave", {}).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.osu_user_id]);

  // When the viewed tab changes, push an immediate upsert so others see the
  // new activity without waiting for the next heartbeat.
  useEffect(() => {
    if (!session?.osu_user_id) return;
    apiRef.current("presenceUpsert", { activity }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity, session?.osu_user_id]);

  return { present, loading };
}