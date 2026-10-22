import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import StaffAccessDenied from "@/components/admin/StaffAccessDenied";

export default function StaffRoute({ requiredRole }) {
  const { session, isGuest } = useOsuAuth();
  const { pathname } = useLocation();
  const token = session?.access_token;
  const identity = session?.osu_user_id;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    // Preview guest only (never exists on the published site): show the admin UI without a server check.
    if (isGuest) {
      setResult({ token, identity, pathname, attempt, roles: ["admin", "news", "pooler", "ref"] });
      return;
    }
    let cancelled = false;
    base44.functions.invoke("admin_api", { action: "staffPing", access_token: token })
      .then(({ data }) => {
        if (cancelled) return;
        const roles = data?.ok === true && Array.isArray(data.roles)
          ? data.roles.filter(role => ["admin", "news", "pooler", "ref"].includes(role)) : [];
        setResult({ token, identity, pathname, attempt, roles });
      })
      .catch(error => {
        if (cancelled) return;
        const status = error?.response?.status || error?.status;
        setResult({ token, identity, pathname, attempt, roles: [], unavailable: status !== 401 && status !== 403 });
      });
    return () => { cancelled = true; };
  }, [token, identity, pathname, attempt]);
  const loading = <div className="flex min-h-screen items-center justify-center"><Loader2 aria-label="Verificando acesso" className="h-6 w-6 animate-spin text-primary" /></div>;
  if (!result || result.token !== token || result.identity !== identity || result.pathname !== pathname || result.attempt !== attempt) return loading;
  if (!result.roles.length || (requiredRole && !result.roles.includes(requiredRole))) {
    return <StaffAccessDenied unavailable={result.unavailable} onRetry={() => setAttempt(value => value + 1)} />;
  }
  // Admin modules mount (and lazy imports load) only after a positive server response.
  // Every privileged request must still enforce authorization on the server.
  return <Suspense fallback={loading}><Outlet context={{ roles: result.roles }} /></Suspense>;
}