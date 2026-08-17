import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PlayerBanner from "@/components/player/PlayerBanner";
import PlayerRankStats from "@/components/player/PlayerRankStats";
import PlayerStatsTable from "@/components/player/PlayerStatsTable";
import PlayerBottomStats from "@/components/player/PlayerBottomStats";
import PlayerBio from "@/components/player/PlayerBio";
import PlayerDanProgress from "@/components/player/PlayerDanProgress";

// Public player profile. Layout mirrors the osu! profile (breadcrumb → tabs →
// banner → rank/stats/bio) in the site's design tokens, with a Dans tab added
// for our tiered-course progress.
export default function Player() {
  const { osuUserId } = useParams();
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("info");

  useEffect(() => {
    setUser(null);
    setError(null);
    base44.functions
      .invoke("osu_api", { action: "user", osu_user_id: osuUserId })
      .then((data) => setUser(data))
      .catch((e) => setError(e?.message || "Falha ao carregar perfil."));
  }, [osuUserId]);

  const tabs = [
    { id: "info", label: "info" },
    { id: "dans", label: "Dans" },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="text-xs text-muted-foreground">Informações do jogador</div>

        <div className="mt-2 flex gap-6 border-b border-border">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={
                "border-b-2 px-1 pb-2 text-sm font-medium transition-colors " +
                (tab === t.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground")
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        {error ? (
          <div className="mt-12 flex flex-col items-center gap-3 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        ) : !user ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <div className="mt-6">
              <PlayerBanner user={user} />
            </div>
            {tab === "info" ? (
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <div className="space-y-4">
                  <PlayerRankStats user={user} />
                  <PlayerBio user={user} />
                </div>
                <div className="space-y-4">
                  <PlayerStatsTable user={user} />
                  <PlayerBottomStats user={user} />
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <h2 className="font-heading text-lg font-bold tracking-tight">Progresso nos Dans</h2>
                <p className="text-sm text-muted-foreground">Dans completados e score por skillset.</p>
                <div className="mt-4">
                  <PlayerDanProgress osuUserId={osuUserId} />
                </div>
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}