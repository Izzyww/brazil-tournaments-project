import { useState } from "react";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function LobbyRefereeActions({ lobby, session, onUpdated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mine = lobby.referee_osu_user_id ? String(lobby.referee_osu_user_id) === String(session?.osu_user_id) : !!lobby.referee && lobby.referee === session?.username;
  const canRef = session?.isAdmin || session?.roles?.includes("admin") || session?.roles?.includes("ref");
  const update = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await base44.functions.invoke("admin_api", {
        action: mine ? "releaseLobbyReferee" : "claimLobbyReferee", lobby_id: lobby.id, access_token: session?.access_token,
      });
      onUpdated(data.row);
    } catch (e) {
      if (e?.response?.data?.row) onUpdated(e.response.data.row);
      setError(e?.response?.data?.error || "Não foi possível atualizar o juiz. Tente novamente.");
    } finally { setBusy(false); }
  };
  if (!canRef) return null;
  return (
    <div className="flex shrink-0 flex-col items-start gap-1">
      {(mine || !(lobby.referee || lobby.referee_osu_user_id)) && (
        <button type="button" disabled={busy} onClick={update} className="inline-flex h-8 w-fit items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border bg-background px-2 text-xs font-semibold text-foreground hover:bg-secondary disabled:cursor-wait disabled:opacity-60">
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span className={mine ? "text-destructive" : ""}>{mine ? "Sair de juiz" : "Reffar Lobby"}</span>
        </button>
      )}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}