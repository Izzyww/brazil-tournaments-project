import { useEffect, useRef, useState } from "react";

export default function useDraftPlayers(api) {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [cursor, setCursor] = useState(null);
  const pending = useRef(false);
  const fetchPlayers = async (nextCursor) => {
    const { data } = await api("listDraftPlayers", nextCursor ? { cursor: nextCursor } : {});
    if (!Array.isArray(data.rows)) throw new Error("Não foi possível carregar os jogadores.");
    setPlayers(previous => nextCursor ? [...previous, ...data.rows] : data.rows);
    setCursor(data.has_more ? data.next_cursor : null);
  };
  const load = async (nextCursor) => {
    setLoading(true);
    setError(null);
    try { await fetchPlayers(nextCursor); }
    catch (err) { setError(err?.response?.data?.error || err.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const mutate = async (action, payload) => {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      await api(action, payload);
      await fetchPlayers();
      return true;
    } catch (err) {
      setError(err?.response?.data?.error || err.message);
      return false;
    } finally { pending.current = false; setBusy(false); }
  };
  return { players, loading, busy, error, cursor, load, mutate };
}