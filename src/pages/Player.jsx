import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { useDanProgress } from "@/hooks/useDanProgress";
import { useDanRank } from "@/hooks/useDanRank";
import { resolvePlayerRef } from "@/lib/owcEditions";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PlayerBanner from "@/components/player/PlayerBanner";
import PlayerDanHero from "@/components/player/PlayerDanHero";
import PlayerBio from "@/components/player/PlayerBio";
import PlayerBottomStats from "@/components/player/PlayerBottomStats";
import PlayerDanProgress from "@/components/player/PlayerDanProgress";
import PlayerDanRank from "@/components/player/PlayerDanRank";

// Public player profile. Layout mirrors the osu! profile (breadcrumb → tabs →
// banner → rank/bio/bottom stats) in the site's design tokens, with a Dans
// tab added for our tiered-course progress and a player-chosen playstyle.
export default function Player() {
  const { osuUserId } = useParams();
  const playerRef = resolvePlayerRef(osuUserId);
  const { session } = useOsuAuth();
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("info");
  const [playstyle, setPlaystyle] = useState("mouse");
  const [hasProfile, setHasProfile] = useState(false);
  const [savingStyle, setSavingStyle] = useState(false);
  const { progress, badges, loading: loadingDans } = useDanProgress(user?.id);
  const danRank = useDanRank(user?.id);

  const editable = !!session?.osu_user_id && String(session.osu_user_id) === String(playerRef);
  const fallbackName = /^\d+$/.test(playerRef || "") ? "Jogador" : decodeURIComponent(playerRef || "");

  useEffect(() => {
    setUser(null);
    setError(null);
    base44.functions
      .invoke("osu_api", { action: "user", osu_user_id: playerRef })
      .then((res) => setUser(res.data))
      .catch((e) => setError(e?.message || "Falha ao carregar perfil."));
  }, [playerRef]);

  useEffect(() => {
    if (!user?.id) return;
    base44.entities.PlayerProfile
      .filter({ osu_user_id: String(user.id) }, "-created_date", 1)
      .then((r) => {
        const arr = Array.isArray(r) ? r : r?.items || [];
        if (arr[0]?.playstyle) {
          setPlaystyle(arr[0].playstyle);
          setHasProfile(true);
        } else {
          setHasProfile(false);
        }
      })
      .catch(() => setHasProfile(false));
  }, [user?.id]);

  const changePlaystyle = async (next) => {
    if (savingStyle || !session?.access_token) return;
    setPlaystyle(next);
    setSavingStyle(true);
    try {
      await base44.functions.invoke("osu_auth", {
        action: "setPlaystyle",
        osu_user_id: String(playerRef),
        playstyle: next,
        access_token: session.access_token,
      });
      setHasProfile(true);
    } catch (e) {
      alert(e?.response?.data?.error || e?.message || "Falha ao salvar playstyle.");
    } finally {
      setSavingStyle(false);
    }
  };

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

        <div className="mt-6">
          <PlayerBanner user={user} fallbackName={fallbackName} />
        </div>

        {error ? (
          <div className="mt-6 flex flex-col items-center gap-3 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        ) : !user ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : tab === "info" ? (
          <div className="mt-4 space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <PlayerDanHero user={user} danRank={danRank} />
              <PlayerBio
                user={user}
                playstyle={playstyle}
                hasProfile={hasProfile}
                editable={editable}
                saving={savingStyle}
                onPlaystyleChange={changePlaystyle}
              />
            </div>
            <PlayerBottomStats user={user} badges={badges} />
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            <PlayerDanRank osuUserId={user?.id} danRank={danRank} />
            <div>
              <h2 className="font-heading text-lg font-bold tracking-tight">Progresso nos Dans</h2>
              <p className="text-sm text-muted-foreground">Dans completados e score por skillset.</p>
              <div className="mt-4">
                <PlayerDanProgress progress={progress} loading={loadingDans} />
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}