import { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Loader2, CalendarDays, AlertCircle, ArrowLeft, Check, UserCheck, X, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LobbyPlayersDialog from "@/components/schedule/LobbyPlayersDialog";
import LobbyRefereeCell from "@/components/schedule/LobbyRefereeCell";
import LobbyRefereeActions from "@/components/schedule/LobbyRefereeActions";

const TZ = "America/Sao_Paulo";
const WD = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

function fmtDateBr(dateStr) {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr + "T12:00:00");
    return `${WD[d.getDay()]}, ${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;
  } catch {
    return dateStr;
  }
}
function isoDateBr(iso) {
  if (!iso) return { wd: "", d: "", t: "" };
  try {
    const dt = new Date(iso);
    const ds = dt.toLocaleDateString("en-CA", { timeZone: TZ });
    return {
      wd: WD[new Date(ds + "T12:00:00").getDay()],
      d: ds,
      t: dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }),
    };
  } catch {
    return { wd: "", d: "", t: "" };
  }
}

// Public scheduling: a two-step flow. The landing list shows published "weeks"
// (Schedules). Clicking an active week opens its lobby table, where the player
// reserves a slot. A week auto-deactivates once all its lobbies are played.
export default function Schedule() {
  const { scheduleId } = useParams();
  const navigate = useNavigate();
  const { session } = useOsuAuth();
  const username = session?.username;

  const [loading, setLoading] = useState(true);
  const [schedules, setSchedules] = useState([]);
  const [lobbies, setLobbies] = useState([]);
  const [busy, setBusy] = useState(null);
  const [signupError, setSignupError] = useState("");
  const [playersLobbyId, setPlayersLobbyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, l] = await Promise.all([
        base44.entities.Schedule.list("order", 50),
        base44.entities.ScheduleLobby.list("scheduled_date", 300),
      ]);
      setSchedules(s || []);
      setLobbies(l || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const u1 = base44.entities.ScheduleLobby.subscribe((event) => {
      setLobbies((previous) => {
        if (event.type === "delete") return previous.filter((lobby) => lobby.id !== event.id);
        if (!event.data) return previous;
        if (previous.some((lobby) => lobby.id === event.id)) {
          return previous.map((lobby) => lobby.id === event.id ? { ...lobby, ...event.data } : lobby);
        }
        return event.type === "create" ? [...previous, { ...event.data, id: event.id }] : previous;
      });
    });
    const u2 = base44.entities.Schedule.subscribe(load);
    return () => { u1?.(); u2?.(); };
  }, [load]);

  const lobbiesForSchedule = (sid) => lobbies.filter((l) => l.schedule_id === sid);

  const coveredPools = useMemo(() => {
    const set = new Set();
    if (!username) return set;
    for (const l of lobbies) {
      if (l.players?.includes(username)) {
        if (l.both_pools) { set.add(1); set.add(2); }
        else set.add(l.pool_number);
      }
    }
    return set;
  }, [lobbies, username]);

  // Total distinct pools across published weeks — drives the "cover all pools"
  // copy and the X/Y progress counters, so it adapts to 1, 2, 3… pools.
  const totalPools = useMemo(() => {
    const nums = new Set();
    for (const s of schedules) {
      if (!s.published) continue;
      for (const l of lobbiesForSchedule(s.id)) {
        if (l.both_pools) { nums.add(1); nums.add(2); }
        else if (l.pool_number) nums.add(l.pool_number);
      }
    }
    return Math.max(1, nums.size);
  }, [schedules, lobbies]);

  const poolListLabel = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })
    .format(Array.from({ length: totalPools }, (_, i) => `Pool ${i + 1}`));

  const updateSignup = async (lobby, mode) => {
    if (!username || busy) return;
    setBusy(lobby.id);
    setSignupError("");
    try {
      const { data } = await base44.functions.invoke("admin_api", {
        access_token: session?.access_token, action: "lobbySignup", lobby_id: lobby.id, mode,
      });
      setLobbies((previous) => previous.map((item) =>
        item.id === lobby.id ? { ...item, players: data.players } : item
      ));
    } catch (error) {
      setSignupError(error?.response?.data?.error || "Não foi possível atualizar o agendamento. Tente novamente.");
    } finally {
      setBusy(null);
    }
  };
  const join = (lobby) => updateSignup(lobby, "join");
  const leave = (lobby) => updateSignup(lobby, "leave");

  const joinState = (lobby) => {
    const inLobby = username && lobby.players?.includes(username);
    if (inLobby) return { inLobby: true };
    let reason = "";
    let ok = true;
    if (lobby.both_pools) {
      if (coveredPools.size > 0) { ok = false; }
    } else {
      if (coveredPools.has(lobby.pool_number)) { ok = false; }
    }
    if (ok && lobby.capacity && (lobby.players?.length || 0) >= lobby.capacity) { ok = false; reason = "Lobby cheio"; }
    return { inLobby: false, ok, reason };
  };

  // ---- Week detail ----
  if (scheduleId) {
    const s = schedules.find((x) => x.id === scheduleId);
    const showRefActions = session?.isAdmin || session?.roles?.includes("admin") || session?.roles?.includes("ref");
    const weekLobbies = lobbiesForSchedule(scheduleId).sort((a, b) => new Date(a.scheduled_date) - new Date(b.scheduled_date));
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className={`mx-auto w-full flex-1 px-4 py-8 sm:px-6 ${showRefActions ? "max-w-7xl" : "max-w-6xl"}`}>
          <Link to="/schedule" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Todas as semanas
          </Link>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : !s ? (
            <p className="text-sm text-muted-foreground">Semana não encontrada.</p>
          ) : (
            <>
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">{s.label}</h1>
                <span className="rounded-md border border-border px-2 py-1 text-xs font-semibold">Pool {s.pool_label}</span>
                <span className="text-sm text-muted-foreground">{(s.dates || []).map(fmtDateBr).join(" · ")}</span>
              </div>

              {username && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-card/60 p-3 text-sm">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  <span>{username}</span>
                  <span className="ml-auto text-xs text-muted-foreground">Pools agendados</span>
                  <span className={"rounded-full px-2.5 py-0.5 font-mono text-xs font-bold " + (coveredPools.size >= totalPools ? "bg-accent/15 text-accent" : "bg-destructive/10 text-destructive")}>{coveredPools.size}/{totalPools}</span>
                </div>
              )}
              {!username && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-secondary/40 p-3 text-sm text-muted-foreground">
                  <AlertCircle className="h-4 w-4" /> Entre com osu! para reservar um lobby.
                </div>
              )}

              {signupError && <p role="alert" className="mb-4 text-sm text-destructive">{signupError}</p>}
              <div className="overflow-x-auto">
                <table className={`w-full table-fixed border-collapse text-sm ${showRefActions ? "min-w-[1180px]" : "min-w-[1000px]"}`}>
                  <colgroup>
                    <col className={showRefActions ? "w-[6%]" : "w-[8%]"} /><col className={showRefActions ? "w-[23%]" : "w-[26%]"} /><col className={showRefActions ? "w-[12%]" : "w-[14%]"} />
                    <col className={showRefActions ? "w-[20%]" : "w-[24%]"} /><col className={showRefActions ? "w-[9%]" : "w-[10%]"} /><col className={showRefActions ? "w-[16%]" : "w-[18%]"} />
                    {showRefActions && <col className="w-[14%]" />}
                  </colgroup>
                  <thead className="text-center text-[11px] uppercase tracking-wide text-muted-foreground">
                    <tr className="[&>th:nth-child(-n+6)]:border-y [&>th:nth-child(-n+6)]:border-border [&>th:nth-child(-n+6)]:bg-secondary/60 [&>th:first-child]:border-l [&>th:nth-child(6)]:border-r">
                      <th className="px-4 py-3">ID</th>
                      <th className="px-4 py-3">Data</th>
                      <th className="px-4 py-3">Hora (UTC-3)</th>
                      <th className="px-4 py-3">Juiz</th>
                      <th className="px-4 py-3">Players</th>
                      <th className="px-4 py-3"></th>
                      {showRefActions && <th aria-label="Ações do juiz" />}
                    </tr>
                  </thead>
                  <tbody>
                    {weekLobbies.length === 0 && (
                      <tr><td colSpan={6} className="border-x border-b border-border px-3 py-10 text-center text-muted-foreground">Nenhum lobby nesta semana ainda.</td>{showRefActions && <td />}</tr>
                    )}
                    {weekLobbies.map((l) => {
                      const { wd, d, t } = isoDateBr(l.scheduled_date);
                      const dateLabel = d ? `${wd}, ${d.split("-").reverse().join("/")}` : "—";
                      const st = joinState(l);

                      return (
                        <tr key={l.id} className={"h-12 [&>td:nth-child(-n+6)]:border-b [&>td:nth-child(-n+6)]:border-border [&>td:first-child]:border-l [&>td:nth-child(6)]:border-r " + (l.status === "played" ? "[&>td:nth-child(-n+6)]:bg-muted/30 [&>td:nth-child(-n+6)]:text-muted-foreground [&>td:nth-child(-n+6)]:opacity-50" : username && !st.inLobby && !st.ok ? "[&>td:nth-child(-n+6)]:bg-muted/30 [&>td:nth-child(-n+6)]:text-muted-foreground" : "[&>td:nth-child(-n+6)]:bg-background")}>
                          <td className="px-4 py-3 font-mono font-semibold">{l.lobby_id}</td>
                          <td className="px-4 py-3">{dateLabel}</td>
                          <td className="px-4 py-3 font-mono">{t || "—"}</td>
                          <td className="px-4 py-3">
                            <LobbyRefereeCell lobby={l} />
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <button type="button" onClick={() => setPlayersLobbyId(l.id)} aria-label={`Ver ${l.players?.length || 0} jogadores do lobby ${l.lobby_id}`} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                              <Users className="h-3.5 w-3.5" /> {l.players?.length || 0}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="ml-auto flex h-8 w-36 items-center justify-end">
                            {username && (
                              st.inLobby ? (
                                <button disabled={!!busy} onClick={() => leave(l)} className="inline-flex h-8 w-36 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-border px-3 text-xs font-semibold hover:bg-secondary disabled:cursor-wait disabled:opacity-60">
                                                                   {busy === l.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5 text-accent" />} Inscrito · <span className="text-destructive">Sair</span>
                                </button>
                              ) : st.ok ? (
                                <button disabled={!!busy} onClick={() => join(l)} className="inline-flex h-8 w-36 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-transparent bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-wait disabled:opacity-60">
                                                                   {busy === l.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5" />} Entrar
                                </button>
                              ) : st.reason ? (
                                <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground">
                                  <X className="h-3.5 w-3.5" /> {st.reason}
                                </span>
                              ) : null
                            )}
                            </div>
                          </td>
                          {showRefActions && <td className="py-3 pl-4 align-middle">
                            <LobbyRefereeActions lobby={l} session={session} onUpdated={(row) => setLobbies((previous) => previous.map((item) => item.id === row.id ? { ...item, ...row } : item))} />
                          </td>}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </main>
        <LobbyPlayersDialog lobby={lobbies.find((lobby) => lobby.id === playersLobbyId)} onClose={() => setPlayersLobbyId(null)} />
        <Footer />
      </div>
    );
  }

  // ---- Weeks list ----
  const published = schedules.filter((s) => s.published);
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">Agendamento</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Escolha uma semana e reserve um lobby. Você precisa cobrir <strong>{poolListLabel}</strong>.
          </p>
        </div>

        {username && (
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/60 p-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium">{username}</span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Pools agendados</span>
              <span className={"rounded-full px-3 py-1 font-mono text-sm font-bold " + (coveredPools.size >= totalPools ? "bg-accent/15 text-accent" : "bg-destructive/10 text-destructive")}>
                {coveredPools.size}/{totalPools}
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
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : published.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Nenhuma semana publicada ainda.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {published.map((s) => {
              const ls = lobbiesForSchedule(s.id);
              const played = ls.filter((l) => l.status === "played").length;
              const done = ls.length > 0 && played === ls.length;
              return (
                <button
                  key={s.id}
                  disabled={done}
                  onClick={() => navigate(`/schedule/${s.id}`)}
                  className={"text-left rounded-xl border p-4 transition-colors " + (done ? "cursor-not-allowed border-border bg-secondary/30 opacity-60" : "border-border bg-card/60 hover:border-primary")}
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-primary/10 px-2 py-1 text-xs font-bold text-primary">Pool {s.pool_label}</span>
                    {done && <span className="rounded bg-secondary px-2 py-1 text-xs font-medium text-muted-foreground">Concluído</span>}
                  </div>
                  <h2 className="mt-2 font-heading text-lg font-bold tracking-tight">{s.label}</h2>
                  <div className="mt-1 text-xs text-muted-foreground">{(s.dates || []).map(fmtDateBr).join(" · ")}</div>
                  <div className="mt-2 text-xs text-muted-foreground">{ls.length} lobbies · {played} jogados</div>
                </button>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}