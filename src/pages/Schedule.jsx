import { useEffect, useState, useMemo, useCallback } from "react";
import { Loader2, CalendarDays, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LobbyCard, { fmtDate } from "@/components/schedule/LobbyCard";

// Public lobby scheduling page. Shows released-pool lobbies grouped by
// tournament; logged-in registered players join/leave with 2-pool validity.
export default function Schedule() {
  const { session } = useOsuAuth();
  const username = session?.username;

  const [loading, setLoading] = useState(true);
  const [lobbyRows, setLobbyRows] = useState([]); // [{lobby, mappool}]
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [lobbies, pools] = await Promise.all([
        base44.entities.ScheduleLobby.list("scheduled_date", 200),
        base44.entities.Mappool.list("-created_date", 50),
      ]);
      const poolById = {};
      for (const p of pools || []) poolById[p.id] = p;
      const rows = (lobbies || [])
        .map((l) => ({ lobby: l, mappool: poolById[l.mappool_id] }))
        .filter((r) => r.mappool && r.mappool.status === "released");
      setLobbyRows(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const unsub = base44.entities.ScheduleLobby.subscribe(() => load());
    return unsub;
  }, [load]);

  // Pools the current user already has covered (across all their lobbies)
  const coveredPools = useMemo(() => {
    const set = new Set();
    if (!username) return set;
    for (const { lobby } of lobbyRows) {
      if (lobby.players?.includes(username)) {
        if (lobby.both_pools) {
          set.add(1);
          set.add(2);
        } else {
          set.add(lobby.pool_number);
        }
      }
    }
    return set;
  }, [lobbyRows, username]);

  const grouped = useMemo(() => {
    const byT = {};
    for (const r of lobbyRows) {
      const t = r.mappool.tournament || "Tryouts";
      (byT[t] = byT[t] || []).push(r);
    }
    for (const t of Object.keys(byT)) byT[t].sort((a, b) => new Date(a.lobby.scheduled_date) - new Date(b.lobby.scheduled_date));
    return byT;
  }, [lobbyRows]);

  const poolLabel = (r) =>
    r.lobby.both_pools ? "Pool 1 + 2" : `Pool ${r.lobby.pool_number}`;

  const join = async (lobby) => {
    if (!username || busy) return;
    setBusy(true);
    try {
      await base44.functions.invoke("admin_api", {
        access_token: session?.access_token,
        action: "lobbySignup",
        lobby_id: lobby.id,
        mode: "join",
      });
    } finally {
      setBusy(false);
    }
  };

  const leave = async (lobby) => {
    if (!username || busy) return;
    setBusy(true);
    try {
      await base44.functions.invoke("admin_api", {
        access_token: session?.access_token,
        action: "lobbySignup",
        lobby_id: lobby.id,
        mode: "leave",
      });
    } finally {
      setBusy(false);
    }
  };

  const coveredCount = coveredPools.size;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
            Agendamento de Lobbies
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Escolha seus lobbies para jogar os dois pools. Você precisa cobrir <strong>Pool 1</strong> e <strong>Pool 2</strong>.
          </p>
        </div>

        {/* Player status */}
        {username && (
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/60 p-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium">{username}</span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Pools agendados</span>
              <span
                className={`rounded-full px-3 py-1 font-mono text-sm font-bold ${
                  coveredCount >= 2
                    ? "bg-accent/15 text-accent"
                    : "bg-destructive/10 text-destructive"
                }`}
              >
                {coveredCount}/2
              </span>
            </div>
          </div>
        )}

        {!username && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-border bg-secondary/40 p-3 text-sm text-muted-foreground">
            <AlertCircle className="h-4 w-4" /> Entre com osu! para se inscrever nos lobbies.
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : lobbyRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Nenhum lobby agendado ainda.
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(grouped).map(([tournament, rows]) => (
              <section key={tournament}>
                <h2 className="mb-3 font-heading text-lg font-bold tracking-tight">{tournament}</h2>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {rows.map((r) => (
                    <LobbyCard
                      key={r.lobby.id}
                      lobby={r.lobby}
                      poolLabel={poolLabel(r)}
                      username={username}
                      coveredPools={coveredPools}
                      onJoin={() => join(r.lobby)}
                      onLeave={() => leave(r.lobby)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}