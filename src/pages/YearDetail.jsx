import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RosterCard from "@/components/RosterCard";
import { Image } from "@/components/ui/image";
import { STANDINGS, getEdition, canonicalUsername } from "@/lib/owcEditions";
import { ArrowLeft, Trophy, MessageSquare, Film } from "lucide-react";

const ROUNDS = ["Group Stage", "Round of 16", "Quarterfinals", "Semifinals", "Finals"];

export default function YearDetail() {
  const { editionId } = useParams();
  const edition = getEdition(editionId);
  const [players, setPlayers] = useState([]);
  const [year, setYear] = useState(null);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.RosterPlayer.list("-year", 500)
        .then((d) => (Array.isArray(d) ? d : d?.items || []))
        .catch(() => []),
      base44.entities.TournamentYear.list("-year", 50)
        .then((d) => (Array.isArray(d) ? d : d?.items || []))
        .catch(() => []),
    ]).then(([allPlayers, years]) => {
      setPlayers(allPlayers.filter((p) => p.edition === editionId));
      const c = {};
      allPlayers.forEach((p) => {
        const key = canonicalUsername(p.username);
        c[key] = (c[key] || 0) + 1;
      });
      setCounts(c);
      const yr = parseInt(editionId, 10);
      setYear(!isNaN(yr) ? years.find((y) => y.year === yr) || null : null);
      setLoading(false);
    });
  }, [editionId]);

  if (!edition) {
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

  const standing = STANDINGS[edition.id];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-24 sm:px-6">
        <Link to="/history" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Voltar ao Histórico
        </Link>

        <div className="relative mt-4 overflow-hidden rounded-3xl border border-border bg-card/60 backdrop-blur-md">
          <div className="absolute inset-0">
            {edition.banner ? (
              <Image src={edition.banner} alt="" fittingType="fill" className="h-full w-full scale-125 object-cover opacity-40 blur-sm" />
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

        {year?.description && (
          <section className="mt-10">
            <h2 className="font-heading text-xl font-extrabold tracking-tight">A campanha</h2>
            <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">{year.description}</p>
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
            <div className="mt-5 grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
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
          <h2 className="font-heading text-xl font-extrabold tracking-tight">Vídeos das rodadas</h2>
          <p className="mt-1 text-sm text-muted-foreground">Links de cada jogo — alguns serão adicionados em breve.</p>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ROUNDS.map((round) => {
              const id = round === "Finals" && year?.highlight_video_id ? year.highlight_video_id : "";
              return (
                <div key={round} className="overflow-hidden rounded-2xl border border-border bg-card/60 backdrop-blur-md">
                  <div className="relative aspect-video overflow-hidden bg-secondary">
                    {id ? (
                      <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer" className="group block h-full w-full">
                        <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt={round} loading="lazy" className="h-full w-full object-cover opacity-80 transition-transform group-hover:scale-105" />
                        <div className="absolute inset-0 flex items-center justify-center bg-background/30">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background/70 backdrop-blur">
                            <Film className="h-5 w-5 text-primary" />
                          </span>
                        </div>
                      </a>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                        <Film className="h-6 w-6" />
                        <span className="text-xs">Link a ser adicionado</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3 text-sm font-medium">{round}</div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-xl font-extrabold tracking-tight">Vozes do elenco</h2>
          <p className="mt-1 text-sm text-muted-foreground">Depoimentos dos jogadores sobre a campanha.</p>
          <div className="mt-5 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            <MessageSquare className="mx-auto mb-2 h-6 w-6 opacity-50" />
            Sem depoimentos cadastrados para esta edição ainda.
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}