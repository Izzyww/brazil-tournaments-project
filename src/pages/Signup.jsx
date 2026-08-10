import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import confetti from "canvas-confetti";
import Navbar from "@/components/Navbar";
import PopButton from "@/components/PopButton";
import { useOsuAuth } from "@/lib/osuAuth";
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
  const { setSession, beginOsu } = useOsuAuth();
  const navigate = useNavigate();
  const [stage, setStage] = useState("idle");
  const [signup, setSignup] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (!code) return;
    const state = params.get("state") || "signup";
    setStage("fetching");
    const redirect_uri = window.location.origin + "/signup";

    base44.functions
      .invoke("osu_auth", {
        action: "callback",
        code,
        redirect_uri,
        createSignup: state === "signup",
      })
      .then((res) => {
        const { profile, isAdmin, signup: sg, access_token } = res.data;
        setSession({
          username: profile.username,
          avatar_url: profile.avatar_url,
          global_rank: profile.global_rank,
          country_code: profile.country_code,
          isAdmin,
          access_token,
        });
        window.history.replaceState({}, "", "/signup");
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
      })
      .catch((e) => {
        setError(e?.response?.data?.error || e?.message || "Failed to sync your osu! profile.");
        setStage("error");
        window.history.replaceState({}, "", "/signup");
      });
  }, []);

  const startSignup = async () => {
    setStage("authing");
    setError("");
    try {
      await beginOsu("signup");
    } catch (e) {
      setError(e?.response?.data?.error || "Could not start osu! sign-in.");
      setStage("error");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        {stage === "idle" && (
          <div className="rounded-3xl border border-border bg-card/60 p-8 text-center backdrop-blur-md sm:p-12">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="relative flex h-4 w-4 items-center justify-center">
                <span className="absolute inset-0 rounded-full border-2 border-primary/60 animate-pulse-ring" />
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              osu! World Cup Tryouts
            </span>
            <h1 className="mt-6 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
              Sign up for Team Brazil
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
              Authenticate with your osu! account and we'll pull your profile automatically — username,
              avatar, global rank, PP, and accuracy. One click and you're registered.
            </p>
            <div className="mt-8 flex justify-center">
              <PopButton onClick={startSignup} size="lg" className="gap-2 px-8">
                <span className="relative flex h-5 w-5 items-center justify-center">
                  <span className="absolute inset-0 rounded-full border-2 border-primary-foreground/70" />
                  <span className="h-2 w-2 rounded-full bg-primary-foreground" />
                </span>
                Sign in with osu!
              </PopButton>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              We only read your public profile. No password, no DMs, no spam.
            </p>
          </div>
        )}

        {stage === "authing" && (
          <div className="rounded-3xl border border-border bg-card/60 p-12 text-center backdrop-blur-md">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Redirecting to osu!…</p>
          </div>
        )}

        {stage === "fetching" && (
          <div className="rounded-3xl border border-border bg-card/60 p-12 text-center backdrop-blur-md">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Syncing your osu! profile…</p>
          </div>
        )}

        {stage === "done" && signup && (
          <div className="rounded-3xl border border-accent/40 bg-card/60 p-8 backdrop-blur-md sm:p-12">
            <div className="flex items-center gap-2 text-accent">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-semibold">Profile synced — you're registered!</span>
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
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label="Global Rank" value={signup.global_rank ? `#${signup.global_rank}` : "—"} />
              <Stat label="Country Rank" value={signup.country_rank ? `#${signup.country_rank}` : "—"} />
              <Stat label="PP" value={signup.pp != null ? Math.round(signup.pp).toString() : "—"} />
              <Stat
                label="Accuracy"
                value={signup.accuracy != null ? `${Number(signup.accuracy).toFixed(2)}%` : "—"}
              />
            </div>
            <div className="mt-6 rounded-xl border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Status: Pending review.</span> The coaching
              staff will evaluate your profile. You're registered for Team Brazil tryouts — boa sorte!
            </div>
          </div>
        )}

        {stage === "error" && (
          <div className="rounded-3xl border border-destructive/40 bg-card/60 p-8 text-center backdrop-blur-md sm:p-12">
            <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
            <p className="mt-4 font-medium">Something went wrong</p>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
            <div className="mt-6 flex justify-center">
              <PopButton variant="outline" onClick={() => setStage("idle")}>
                Try again
              </PopButton>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}