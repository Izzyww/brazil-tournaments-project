import { Loader2, Calendar, Users, Flag, X, Check, Lock, UserCheck } from "lucide-react";

const TZ = "America/Sao_Paulo";

export function fmtDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      timeZone: TZ,
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

// One lobby card for the public scheduling page. Handles join/leave visibility
// rules: a player can only join a pool they don't already have, and "both" is
// hidden once they've committed to any single pool.
export default function LobbyCard({
  lobby,
  poolLabel,
  username,
  coveredPools,
  onJoin,
  onLeave,
}) {
  const inLobby = username && lobby.players?.includes(username);
  const covers = lobby.both_pools ? new Set([1, 2]) : new Set([lobby.pool_number]);

  let canJoin = false;
  let reason = "";
  if (!inLobby) {
    if (lobby.both_pools) {
      canJoin = coveredPools.size === 0;
      if (!canJoin) reason = "Você já agendou um pool";
    } else {
      canJoin = !coveredPools.has(lobby.pool_number);
      if (!canJoin) reason = `Você já agendou o Pool ${lobby.pool_number}`;
    }
    if (canJoin && lobby.capacity && (lobby.players?.length || 0) >= lobby.capacity) {
      canJoin = false;
      reason = "Lobby cheio";
    }
  }

  const countHidden = !lobby.published;

  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-bold text-primary">{poolLabel}</span>
            <span className="font-mono text-sm font-semibold">{lobby.lobby_id}</span>
            {lobby.both_pools && (
              <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-secondary-foreground">ambos</span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" /> {fmtDate(lobby.scheduled_date)}
          </div>
          {lobby.referee && (
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Flag className="h-3.5 w-3.5" /> {lobby.referee}
            </div>
          )}
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            {countHidden ? (
              <span className="inline-flex items-center gap-1 text-muted-foreground/60">
                <Lock className="h-3 w-3" /> —
              </span>
            ) : (
              <span className="font-semibold text-foreground">
                {lobby.players?.length || 0}
                {lobby.capacity ? `/${lobby.capacity}` : ""}
              </span>
            )}
          </div>
        </div>
      </div>

      {lobby.comment && (
        <p className="mt-2 rounded-md bg-secondary/50 px-2 py-1 text-[11px] text-muted-foreground">{lobby.comment}</p>
      )}

      {username && (
        <div className="mt-2.5 border-t border-border/60 pt-2">
          {inLobby ? (
            <button
              onClick={onLeave}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary"
            >
              <Check className="h-3.5 w-3.5 text-accent" /> Inscrito · <span className="text-destructive">Sair</span>
            </button>
          ) : canJoin ? (
            <button
              onClick={onJoin}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              <UserCheck className="h-3.5 w-3.5" /> Entrar
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground">
              <X className="h-3.5 w-3.5" /> {reason}
            </span>
          )}
        </div>
      )}
    </div>
  );
}