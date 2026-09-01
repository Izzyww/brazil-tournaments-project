import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RosterCard from "@/components/RosterCard";
import YearAdminPanel from "@/components/history/YearAdminPanel";
import EditionMatchCard from "@/components/history/EditionMatchCard";
import { Image } from "@/components/ui/image";
import { STANDINGS, getEdition, canonicalUsername, profileUrlFor, identityKey } from "@/lib/owcEditions";
import { useOsuAuth } from "@/lib/osuAuth";
import CommentaryComposer from "@/components/history/CommentaryComposer";
import { ArrowLeft, Trophy, MessageSquare, Film, Swords } from "lucide-react";

const ROUND_ORDER = ["Group Stage", "Round of 32", "Round of 16", "Quarterfinals", "Semifinals", "Finals", "Grand Finals"];
const roundRank = (r) => {
  const i = ROUND_ORDER.indexOf(r);
  return i === -1 ? 99 : i;
};

export default function YearDetail() {
  const { editionId } = useParams();
  const staticEdition = getEdition(editionId);
  const edition = staticEdition || { id: editionId, label: editionId, banner: "" };
  const { session } = useOsuAuth();
  const isAdmin = !!session?.isAdmin;

  const [players, setPlayers] = useState([]);
  const [year, setYear] = useState(null);
  const [roundVideos, setRoundVideos] = useState([]);
  const [commentary, setCommentary] = useState([]);
  const [matches, setMatches] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);

  const api = (action, payload = {}) =>
    base44.functions.invoke("admin_api", {
      access_token: session?.access_token,
      action,
      ...payload,
    });

  const load = () => {
    setLoading(true);
    Promise.all([
      base44.entities.RosterPlayer
        .list("-year", 500)
        .then((d) => (Array.isArray(d) ? d : d?.items || []))
        .catch(() => []),
      base44.entities.TournamentYear
        .list("-year", 50)
        .then((d) => (Array.isArray(d) ? d : d?.items || []))
        .catch(() => []),
      base44.entities.RoundVideo
        .filter({ edition: String(editionId) })
        .then((d) => (Array.isArray(d) ? d : d?.items || []))
        .catch(() => []),
      base44.entities.PlayerCommentary
        .filter({ edition: String(editionId) })
        .then((d) => (Array.isArray(d) ? d : d?.items || []))
        .catch(() => []),
      base44.entities.EditionMatch
        .filter({ edition: String(editionId) })
        .then((d) => (Array.isArray(d) ? d : d?.items || []))
        .catch(() => []),
    ]).then(([allPlayers, years, vids, comm, mt]) => {
      setPlayers(allPlayers.filter((p) => p.edition === editionId));
      const yr = parseInt(editionId, 10);
      setYear(!isNaN(yr) ? years.find((y) => y.year === yr) || null : null);
      const c = {};
      allPlayers.forEach((p) => {
        const key = canonicalUsername(p.username);
        c[key] = (c[key] || 0) + 1;
      });
      setCounts(c);
      setRoundVideos(vids);
      setCommentary(comm);
      setMatches(mt);
      setLoading(false);
    });
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editionId]);

  if (!loading && !staticEdition && !year) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-extrabold">Edição não encontrada</h1>
          <Link to="/history" className="mt-4 inline-flex items-center gap-2 text-primary hover:underline">
            <ArrowLeft className="h-4 w-4" /> Voltar ao Histórico
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const banner = year?.banner_url || edition.banner;
  const standing = year
    ? { stage: year.placement || "—", standing: year.result_label || "" }
    : STANDINGS[edition.id];
  const description = year?.description;
  const sortedVideos = [...roundVideos].sort((a, b) => roundRank(a.round) - roundRank(b.round));

  // Can the logged-in roster player add their own statement here? Matches by
  // alias identity (survives renames we've mapped) or by cached osu avatar URL.
  const myKey = session ? identityKey({ username: session.username }) : null;
  const canComment =
    !!session?.access_token &&
    players.some(
      (p) =>
        identityKey(p) === myKey ||
        (p.avatar_url && session.avatar_url && p.avatar_url === session.avatar_url)
    );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-24 sm:px-6">
        <Link to="/history" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Voltar ao Histórico
        </Link>

        {isAdmin && (
          <div className="mt-4">
            <YearAdminPanel
              editionId={editionId}
              year={year}
              roster={players}
              roundVideos={roundVideos}
              commentary={commentary}
              matches={matches}
              api={api}
              reload={load}
            />
          </div>
        )}

        <div className="relative mt-4 overflow-hidden rounded-3xl border border-border bg-card/60 backdrop-blur-md">
          <div className="absolute inset-0">
            {banner ? (
              <Image src={banner} alt="" fittingType="fill" className="h-full w-full scale-125 object-cover opacity-40 blur-sm" />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-primary/20 via-accent/10 to-transparent" />
            )}
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/70 to-background/30" />
          <div className="relative z-10 px-6 py-12 sm:px-10 sm:py-14">
            <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">osu! World Cup</div>
            <div className="mt-2 font-heading text-6xl font-extrabold leading-none tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] sm:text-7xl">
              {edition.label}
            </div>
            {standing && (
              <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-sm backdrop-blur">
                <Trophy className="h-4 w-4 text-primary" />
                <span className="font-heading font-bold">{standing.stage}</span>
                <span className="text-primary">· {standing.standing}</span>
              </div>
            )}
          </div>
        </div>

        {description && (
          <section className="mt-10">
            <h2 className="font-heading text-xl font-extrabold tracking-tight">A campanha</h2>
            <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">{description}</p>
          </section>
        )}

        <section className="mt-10">
          <h2 className="font-heading text-xl font-extrabold tracking-tight">Elenco</h2>
          <p className="mt-1 text-sm text-muted-foreground">{players.length} jogadores · o selo indica OWCs disputadas</p>
          {loading ? (
            <p className="mt-4 text-muted-foreground">Carregando elenco…</p>
          ) : players.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Roster ainda não cadastrado para esta edição.</p>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {players.map((p) => (
                <RosterCard
                  key={p.id}
                  username={p.username}
                  avatar_url={p.avatar_url}
                  global_rank={p.global_rank}
                  country_rank={p.country_rank}
                  owcCount={counts[canonicalUsername(p.username)]}
                />
              ))}
            </div>
          )}
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-xl font-extrabold tracking-tight">Partidas</h2>
          <p className="mt-1 text-sm text-muted-foreground">Resultados e links dos jogos (MP) da campanha.</p>
          {matches.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              <Swords className="mx-auto mb-2 h-6 w-6 opacity-50" />
              Nenhuma partida cadastrada para esta edição ainda.
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              {Object.entries(
                [...matches]
                  .sort((a, b) => roundRank(a.round) - roundRank(b.round) || (a.order || 0) - (b.order || 0))
                  .reduce((acc, m) => {
                    (acc[m.round] = acc[m.round] || []).push(m);
                    return acc;
                  }, {})
              ).map(([round, ms]) => (
                <div key={round}>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">{round}</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {ms.map((m) => (
                      <EditionMatchCard key={m.id} match={m} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-xl font-extrabold tracking-tight">Vídeos das rodadas</h2>
          <p className="mt-1 text-sm text-muted-foreground">Links de cada jogo — adicionados pelo admin.</p>
          {sortedVideos.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              <Film className="mx-auto mb-2 h-6 w-6 opacity-50" />
              Nenhum vídeo cadastrado para esta edição ainda.
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sortedVideos.map((v) => {
                const ytId = v.video_id || (/(?:youtu\.be\/|v=)([A-Za-z0-9_-]{11})/.exec(v.vod_url || "") || [])[1] || null;
                const href = v.vod_url || (ytId ? `https://www.youtube.com/watch?v=${ytId}` : null);
                const isTwitch = /twitch\.tv/.test(v.vod_url || "");
                const thumb = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null;
                return (
                  <div key={v.id} className="overflow-hidden rounded-2xl border border-border bg-card/60 backdrop-blur-md">
                    <div className="relative aspect-video overflow-hidden bg-secondary">
                      {href ? (
                        <a href={href} target="_blank" rel="noreferrer" className="group block h-full w-full">
                          {thumb ? (
                            <img src={thumb} alt={v.round} loading="lazy" className="h-full w-full object-cover opacity-80 transition-transform group-hover:scale-105" />
                          ) : (
                            <div className="h-full w-full bg-gradient-to-br from-secondary to-muted" />
                          )}
                          <div className="absolute inset-0 flex items-center justify-center bg-background/30">
                            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background/70 backdrop-blur">
                              <Film className="h-5 w-5 text-primary" />
                            </span>
                          </div>
                        </a>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-secondary">
                          <Film className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <div className="text-sm font-medium">{v.round}</div>
                      {v.title && <div className="text-xs text-muted-foreground">{v.title}</div>}
                      {isTwitch && <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Twitch VOD</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-xl font-extrabold tracking-tight">Vozes do elenco</h2>
          <p className="mt-1 text-sm text-muted-foreground">Depoimentos dos jogadores sobre a campanha.</p>
          {commentary.length === 0 ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                <MessageSquare className="mx-auto mb-2 h-6 w-6 opacity-50" />
                Sem depoimentos cadastrados para esta edição ainda.
                {canComment ? " Seja o primeiro a adicionar!" : ""}
              </div>
              {canComment && <CommentaryComposer editionId={editionId} session={session} onSaved={load} />}
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {canComment && <CommentaryComposer editionId={editionId} session={session} onSaved={load} />}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {commentary.map((c) => (
                  <div key={c.id} className="rounded-2xl border border-border bg-card/60 p-5 backdrop-blur-md">
                    <div className="flex items-center gap-3">
                      {c.avatar_url ? (
                        <Image src={c.avatar_url} alt={c.username} className="h-10 w-10 rounded-full" fittingType="fill" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary font-heading text-sm font-extrabold text-muted-foreground">
                          {c.username ? c.username.charAt(0).toUpperCase() : "?"}
                        </div>
                      )}
                      <a href={profileUrlFor(c.username)} target="_blank" rel="noreferrer" className="text-sm font-semibold hover:text-primary">
                        {c.username}
                      </a>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{c.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}