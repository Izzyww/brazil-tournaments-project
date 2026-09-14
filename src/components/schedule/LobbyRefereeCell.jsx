import { useState } from "react";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import LobbyPlayer from "@/components/schedule/LobbyPlayer";

export default function LobbyRefereeCell({ lobby, session, onUpdated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canRef = session?.isAdmin || session?.roles?.includes("admin") || session?.roles?.includes("ref");
  const claim = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await base44.functions.invoke("admin_api", {
        action: "claimLobbyReferee", lobby_id: lobby.id, access_token: session?.access_token,
      });
      onUpdated(data.row);
    } catch (e) {
      if (e?.response?.data?.row) onUpdated(e.response.data.row);
      setError(e?.response?.data?.error || "Não foi possível assumir o lobby. Tente novamente.");
    } finally { setBusy(false); }
  };
  if (lobby.referee) return <LobbyPlayer compact username={lobby.referee} profile={{ osu_user_id: lobby.referee_osu_user_id, avatar_url: lobby.referee_avatar_url }} />;
  return (
    <div className="flex min-h-10 flex-col justify-center gap-1">
      {canRef ? (
        <button type="button" disabled={busy} onClick={claim} className="inline-flex h-8 w-fit items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary disabled:cursor-wait disabled:opacity-60">
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Reffar Lobby
        </button>
      ) : <span>—</span>}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}