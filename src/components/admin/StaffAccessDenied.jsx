import { useState } from "react";
import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useOsuAuth } from "@/lib/osuAuth";

export default function StaffAccessDenied({ unavailable, onRetry }) {
  const { beginOsu } = useOsuAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const login = async () => {
    setBusy(true);
    try { await beginOsu("login"); }
    catch { setError("Não foi possível iniciar o login. Tente novamente."); setBusy(false); }
  };
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <ShieldAlert className="h-10 w-10 text-primary" />
      <h1 className="font-heading text-2xl font-extrabold">{unavailable ? "Verificação indisponível" : "Acesso restrito"}</h1>
      <p className="max-w-sm text-muted-foreground">{unavailable ? "Não foi possível confirmar sua permissão agora. O painel permanece bloqueado; sua sessão não foi encerrada." : "Sua conta não tem permissão para acessar esta área, ou sua sessão expirou."}</p>
      <button onClick={unavailable ? onRetry : login} disabled={busy} className="rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
        {unavailable ? "Tentar novamente" : busy ? "Aguarde…" : "Entrar com osu!"}
      </button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">Voltar ao site</Link>
    </div>
  );
}