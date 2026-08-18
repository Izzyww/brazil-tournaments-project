import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import confetti from "canvas-confetti";
import Navbar from "@/components/Navbar";
import PopButton from "@/components/PopButton";
import { useOsuAuth } from "@/lib/osuAuth";
import { useSiteSettings } from "@/lib/siteSettings";
import { Image } from "@/components/ui/image";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-border bg-secondary/40 p-4">
      <div className="font-heading text-2xl font-extrabold tracking-tight">{value}</div>
      <div className="mt-0.5 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

export default function Signup() {
  const { session, setSession, beginOsu } = useOsuAuth();
  const { tryoutsClosed } = useSiteSettings();
  const navigate = useNavigate();
  const [stage, setStage] = useState("idle");
  const [signup, setSignup] = useState(null);
  const [error, setError] = useState("");
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (!code) return;
    // osu! auth codes are single-use. Strip the code from the URL BEFORE
    // exchanging it so a refresh / double-mount can never re-submit the same
    // code (which osu! rejects) and the browser back-button won't replay it.
    window.history.replaceState({}, "", "/signup");
    const state = params.get("state") || "signup";
    setStage("fetching");
    const redirect_uri = window.location.origin + "/signup";

    // osu!'s token endpoint intermittently 429s the shared backend IP (it's
    // flaky, not a hard block — the logs show interspersed 200s). Retry a
    // couple of times with backoff ONLY on that rate-limit signature so a
    // transient throttle becomes a successful login. Real errors (expired/
    // invalid code, bad credentials) fail immediately — retrying those would
    // just hammer osu! and burn the single-use auth code.
    const isRateLimit = (e) => {
      const msg = (e?.response?.data?.error || e?.message || "").toString();
      return /429|limit|limitando|aguarde/i.test(msg);
    };

    const exchangeOnce = () =>
      base44.functions.invoke("osu_auth", {
        action: "callback",
        code,
        redirect_uri,
        createSignup: state === "signup",
      });

    const MAX_RETRIES = 2;
    (async () => {
      let lastErr = null;
      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
          const res = await exchangeOnce();
          const { profile, isAdmin, roles, isStaff, signup: sg, access_token } = res.data;
          setSession({
            osu_user_id: profile.osu_user_id,
            username: profile.username,
            avatar_url: profile.avatar_url,
            global_rank: profile.global_rank,
            country_rank: profile.country_rank,
            pp: profile.pp,
            accuracy: profile.accuracy,
            play_count: profile.play_count,
            country_code: profile.country_code,
            playstyle: profile.playstyle,
            isAdmin,
            roles: roles || (isAdmin ? ["admin"] : []),
            isStaff: isStaff ?? isAdmin,
            access_token,
          });
          if (state === "signup" && sg) {
            setSignup(sg);
            setStage("done");
            confetti({
              particleCount: 90,
              spread: 75,
              origin: { y: 0.4 },
              colors: ["#F2C94C", "#00F5A0", "#ffffff"],
            });
          } else {
            navigate(isAdmin ? "/admin" : "/", { replace: true });
          }
          return;
        } catch (e) {
          lastErr = e;
          if (!isRateLimit(e) || attempt === MAX_RETRIES) break;
          setRetrying(true);
          await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
        }
      }
      setRetrying(false);
      setError(
        lastErr?.response?.data?.error ||
          lastErr?.message ||
          "Falha ao sincronizar seu perfil do osu!."
      );
      setStage("error");
    })();
  }, []);

  const startSignup = async () => {
    setStage("authing");
    setError("");
    try {
      await beginOsu("signup");
    } catch (e) {
      setError(e?.response?.data?.error || "Não foi possível iniciar o login no osu!.");
      setStage("error");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        {stage === "idle" && (tryoutsClosed ? (
          <div className="rounded-3xl border border-border bg-card/60 p-8 text-center backdrop-blur-md sm:p-12">
            <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
              Inscrições encerradas
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
              As inscrições para as tryouts da Team Brazil estão fechadas no momento. Volte em breve!
            </p>
          </div>
        ) : session?.alreadyRegistered ? (
          <div className="rounded-3xl border border-accent/40 bg-card/60 p-8 text-center backdrop-blur-md sm:p-12">
            <CheckCircle2 className="mx-auto h-8 w-8 text-accent" />
            <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
              Você já está inscrito
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
              Sua inscrição para as tryouts da Team Brazil já foi registrada. Fique de olho no servidor
              do Discord para mais atualizações!
            </p>
          </div>
        ) : (
          <div className="rounded-3xl border border-border bg-card/60 p-8 text-center backdrop-blur-md sm:p-12">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="relative flex h-4 w-4 items-center justify-center">
                <span className="absolute inset-0 rounded-full border-2 border-primary/60 animate-pulse-ring" />
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              osu! World Cup Tryouts
            </span>
            <h1 className="mt-6 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
              Inscreva-se para a Team Brazil
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
              Autentique com sua conta osu! e puxaremos seu perfil automaticamente — nome de usuário,
              avatar, global rank, PP e precisão. Um clique e você está inscrito.
            </p>
            <div className="mt-8 flex justify-center">
              <PopButton onClick={startSignup} size="lg" className="gap-2 px-8">
                <span className="relative flex h-5 w-5 items-center justify-center">
                  <span className="absolute inset-0 rounded-full border-2 border-primary-foreground/70" />
                  <span className="h-2 w-2 rounded-full bg-primary-foreground" />
                </span>
                Entrar com osu!
              </PopButton>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Lemos apenas seu perfil público. Sem senha, sem DMs, sem spam.
            </p>
          </div>
        ))}

        {stage === "authing" && (
          <div className="rounded-3xl border border-border bg-card/60 p-12 text-center backdrop-blur-md">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Redirecionando para o osu!…</p>
          </div>
        )}

        {stage === "fetching" && (
          <div className="rounded-3xl border border-border bg-card/60 p-12 text-center backdrop-blur-md">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Sincronizando seu perfil do osu!…</p>
            {retrying && (
              <p className="mt-1 text-xs text-muted-foreground/80">
                O osu! está instável — tentando novamente…
              </p>
            )}
          </div>
        )}

        {stage === "done" && signup && (
          <div className="rounded-3xl border border-accent/40 bg-card/60 p-8 backdrop-blur-md sm:p-12">
            <div className="flex items-center gap-2 text-accent">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-semibold">Perfil sincronizado — você está inscrito!</span>
            </div>
            <div className="mt-6 flex items-center gap-4">
              {signup.avatar_url && (
                <Image
                  src={signup.avatar_url}
                  alt={signup.username}
                  className="h-16 w-16 rounded-full border border-border"
                  fittingType="fill"
                />
              )}
              <div>
                <div className="font-heading text-2xl font-extrabold">{signup.username}</div>
                <div className="text-sm text-muted-foreground">
                  osu!{signup.country_code ? ` · ${signup.country_code}` : ""}
                </div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-4">
              <Stat label="Global Rank" value={signup.global_rank ? `#${signup.global_rank}` : "—"} />
              <Stat label="Country Rank" value={signup.country_rank ? `#${signup.country_rank}` : "—"} />
              <Stat label="PP" value={signup.pp != null ? Math.round(signup.pp).toString() : "—"} />
            </div>
            <div className="mt-6 rounded-xl border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Status: Registrado!</span> Verifique o
              seu registo na página de Tryouts e fique de olho no servidor do Discord para mais
              atualizações!
            </div>
          </div>
        )}

        {stage === "error" && (
          <div className="rounded-3xl border border-destructive/40 bg-card/60 p-8 text-center backdrop-blur-md sm:p-12">
            <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
            <p className="mt-4 font-medium">Algo deu errado</p>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
            <div className="mt-6 flex justify-center">
              <PopButton variant="outline" onClick={() => setStage("idle")}>
                Tentar novamente
              </PopButton>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}