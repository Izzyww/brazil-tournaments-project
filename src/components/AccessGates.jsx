import { useState } from "react";
import { Loader2, Wrench, ShieldAlert, LogOut, AlertCircle } from "lucide-react";
import { Image } from "@/components/ui/image";
import { useOsuAuth } from "@/lib/osuAuth";

// Convert an ISO-3166 alpha-2 country code into its flag emoji.
function flagEmoji(code) {
  if (!code || code.length !== 2) return "";
  const A = 0x1f1e6;
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => A + c.charCodeAt(0) - 65));
}

// Shown when nobody is logged in: the whole site is gated behind osu! login.
export function LoginGate() {
  const { beginOsu, loginError, clearLoginError, cookieBlocked } = useOsuAuth();
  const [busy, setBusy] = useState(false);

  const login = async () => {
    setBusy(true);
    clearLoginError();
    try {
      await beginOsu("login");
    } catch {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Entre para continuar</h1>
      <p className="max-w-md text-muted-foreground">
        Este site é exclusivo para jogadores do Brasil. Autentique com sua conta do osu! para acessar o histórico, rosters,
        tryouts e mais.
      </p>
      <button
        onClick={login}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <span className="relative flex h-4 w-4 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-primary-foreground/70" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
          </span>
        )}
        Entrar com osu!
      </button>
      {loginError && (
        <div className="flex max-w-md items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-left text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {loginError}
        </div>
      )}
      {cookieBlocked && (
        <div className="flex max-w-md items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-left text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Seu navegador está bloqueando cookies para este site, então o login não permanece salvo. No Chrome, toque no
            menu <span className="font-semibold">⋮</span> → <span className="font-semibold">ⓘ Informações</span> →{" "}
            <span className="font-semibold">Configurações do site</span> → <span className="font-semibold">Cookies</span>{" "}
            → <span className="font-semibold">Permitir</span> e recarregue a página.
          </span>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Lemos apenas seu perfil público. Sem senha.</p>
    </div>
  );
}

// Shown when the logged-in user does not have the Brazilian flag on osu!.
export function NotBrazilianGate({ session, onLogout }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-4 text-center">
      <ShieldAlert className="h-10 w-10 text-primary" />
      <div className="text-5xl">{flagEmoji(session?.country_code) || "🌐"}</div>
      <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Você não deveria estar aqui</h1>
      <p className="max-w-md text-muted-foreground">
        Este site é exclusivo para jogadores com a bandeira do Brasil no perfil do osu!. Detectamos sua conta como{" "}
        <span className="font-semibold text-foreground">{session?.country_code || "—"}</span>
        {session?.username ? ` (${session.username})` : ""}. Se isso estiver incorreto, verifique o país definido no seu
        perfil do osu! e tente novamente.
      </p>
      {session?.avatar_url && (
        <Image src={session.avatar_url} alt={session.username || ""} className="h-16 w-16 rounded-full border border-border" fittingType="fill" />
      )}
      <button
        onClick={onLogout}
        className="inline-flex items-center gap-2 rounded-md border border-border px-5 py-2 text-sm font-medium hover:bg-secondary"
      >
        <LogOut className="h-4 w-4" /> Sair
      </button>
    </div>
  );
}

// Shown when the site is under maintenance. The header (Navbar) is rendered
// above this by the gate, so login + admin buttons remain reachable.
export function MaintenanceScreen() {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="relative flex h-16 w-16 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-primary/40 animate-pulse-ring" />
        <Wrench className="h-7 w-7 text-primary" />
      </div>
      <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Site em manutenção</h1>
      <p className="max-w-md text-muted-foreground">
        Estamos consertando algumas coisas e o portal voltará em breve. Volte mais tarde!
      </p>
      <p className="text-xs uppercase tracking-wide text-muted-foreground/70">— Team Brazil OWC</p>
    </main>
  );
}