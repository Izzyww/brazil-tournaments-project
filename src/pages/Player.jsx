import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Loader2, AlertCircle, RefreshCw } from "lucide-react";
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
import PlayerSkillBars from "@/components/player/PlayerSkillBars";

// Public player profile. The osu! info and the site's Dans progress are shown
// together in a single flow (no tabs), with a player-chosen playstyle.
export default function Player() {
  const { osuUserId } = useParams();
  const playerRef = resolvePlayerRef(osuUserId);
  const { session } = useOsuAuth();
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  const [playstyle, setPlaystyle] = useState("mouse");
  const [hasProfile, setHasProfile] = useState(false);
  const [savingStyle, setSavingStyle] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { skills, badges, loading: loadingDans, error: skillsError } = useDanProgress(user?.id);
  const danRank = useDanRank(user?.id);

  const editable = !!session?.osu_user_id && String(session.osu_user_id) === String(playerRef);
  const fallbackName = /^\d+$/.test(playerRef || "") ? "Jogador" : decodeURIComponent(playerRef || "");

  useEffect(() => {
    setUser(null);
    setError(null);
    base44.functions
      .invoke("osu_api", { action: "user_cached", osu_user_id: playerRef })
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

  const refreshProfile = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await base44.functions.invoke("osu_api", {
        action: "refresh_user",
        osu_user_id: playerRef,
        access_token: session?.access_token,
      });
      setUser(res.data);
      setError(null);
    } catch (e) {
      setError(e?.response?.data?.error || e?.message || "Falha ao atualizar perfil.");
    } finally {
      setRefreshing(false);
    }
  };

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

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div className="text-xs text-muted-foreground">Informações do jogador</div>
          {session?.isAdmin && (
            <button
              type="button"
              onClick={refreshProfile}
              disabled={refreshing}
              className="inline-flex items-center gap-2 border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              {refreshing ? "Atualizando" : "Atualizar"}
            </button>
          )}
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
        ) : (
          <div className="mt-6 space-y-8">
            <div className="space-y-4">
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

            <PlayerSkillBars skills={skills} loading={loadingDans} error={skillsError} />
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}