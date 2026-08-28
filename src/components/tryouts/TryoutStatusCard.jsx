import { Link } from "react-router-dom";
import { useOsuAuth } from "@/lib/osuAuth";
import { useSiteSettings } from "@/lib/siteSettings";
import PopButton from "@/components/PopButton";
import { Image } from "@/components/ui/image";
import { CheckCircle2, UserPlus, LogIn, Lock } from "lucide-react";

// Your registration status for the current tryout season — the single,
// obvious place to answer "am I registered?".
export default function TryoutStatusCard() {
  const { session, beginOsu } = useOsuAuth();
  const { tryoutsClosed } = useSiteSettings();

  if (tryoutsClosed) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card/60 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
          <Lock className="h-5 w-5 text-muted-foreground" />
        </div>
        <div>
          <div className="font-heading text-sm font-bold">Inscrições encerradas</div>
          <div className="text-xs text-muted-foreground">O período de registro para esta temporada terminou.</div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card/60 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
            <LogIn className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <div className="font-heading text-sm font-bold">Entre para se registrar</div>
            <div className="text-xs text-muted-foreground">Você precisa logar com o osu! para se inscrever.</div>
          </div>
        </div>
        <button
          onClick={() => beginOsu("login").catch(() => {})}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
        >
          <LogIn className="h-4 w-4" /> Entrar com osu!
        </button>
      </div>
    );
  }

  if (session.alreadyRegistered) {
    return (
      <Link
        to={`/player/${session.osu_user_id}`}
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/40 bg-primary/5 p-5 transition-colors hover:border-primary/60 hover:bg-primary/10"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15">
            <CheckCircle2 className="h-5 w-5 text-primary" />
          </div>
          <div className="flex items-center gap-3">
            {session.avatar_url && (
              <Image src={session.avatar_url} alt={session.username} className="h-9 w-9 rounded-full" fittingType="fill" />
            )}
            <div>
              <div className="font-heading text-sm font-bold text-primary">Você está inscrito</div>
              <div className="text-xs text-muted-foreground">{session.username}</div>
            </div>
          </div>
        </div>
        <span className="text-xs font-medium text-primary">Ver meu perfil →</span>
      </Link>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card/60 p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
          <UserPlus className="h-5 w-5 text-muted-foreground" />
        </div>
        <div>
          <div className="font-heading text-sm font-bold">Você ainda não se inscreveu</div>
          <div className="text-xs text-muted-foreground">Garanta seu lugar nas tryouts do Brasil.</div>
        </div>
      </div>
      <PopButton to="/signup" variant="default">
        Registrar agora
      </PopButton>
    </div>
  );
}