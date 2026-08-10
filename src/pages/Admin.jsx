import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Heart, Loader2, ShieldAlert } from "lucide-react";

const STATUSES = ["pending", "reviewing", "shortlisted", "accepted", "rejected"];

function NoAccess() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <ShieldAlert className="h-10 w-10 text-primary" />
      <h1 className="font-heading text-2xl font-extrabold">Admins only</h1>
      <p className="max-w-sm text-muted-foreground">
        You need to be signed in as an admin to view tryout applicants.
      </p>
      <Link
        to="/login"
        className="rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
      >
        Sign in
      </Link>
    </div>
  );
}

export default function Admin() {
  const [user, setUser] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        setUser(u);
      } catch {
        setUser(null);
      }
      try {
        const d = await base44.entities.TryoutSignup.list("-created_date", 200);
        setRows(Array.isArray(d) ? d : d?.items || []);
      } catch {
        setRows([]);
      }
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!user || user.role !== "admin") return <NoAccess />;

  const toggleHeart = async (r) => {
    setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, hearted: !x.hearted } : x)));
    try {
      await base44.entities.TryoutSignup.update(r.id, { hearted: !r.hearted });
    } catch {
      setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, hearted: r.hearted } : x)));
    }
  };

  const setStatus = async (id, status) => {
    setRows((prev) => prev.map((x) => (x.id === id ? { ...x, status } : x)));
    try {
      await base44.entities.TryoutSignup.update(id, { status });
    } catch {
      /* optimistic; will reconcile on next load */
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Applicants</h1>
        <p className="mt-1 text-muted-foreground">
          {rows.length} tryout signups · heart to shortlist
        </p>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3"></th>
                <th className="p-3">Player</th>
                <th className="p-3">Global</th>
                <th className="p-3">Country</th>
                <th className="p-3">PP</th>
                <th className="p-3">Acc</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className={`border-t border-border transition-colors ${
                    r.hearted ? "bg-accent/5" : ""
                  }`}
                >
                  <td className="p-3">
                    <button onClick={() => toggleHeart(r)} aria-label="Shortlist">
                      <Heart
                        className={`h-4 w-4 ${
                          r.hearted ? "fill-accent text-accent" : "text-muted-foreground"
                        }`}
                      />
                    </button>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      {r.avatar_url && (
                        <Image
                          src={r.avatar_url}
                          alt={r.username}
                          className="h-8 w-8 rounded-full"
                          fittingType="fill"
                        />
                      )}
                      <span className="font-medium">{r.username}</span>
                    </div>
                  </td>
                  <td className="p-3">{r.global_rank ? `#${r.global_rank}` : "—"}</td>
                  <td className="p-3">{r.country_rank ? `#${r.country_rank}` : "—"}</td>
                  <td className="p-3">{r.pp != null ? Math.round(r.pp) : "—"}</td>
                  <td className="p-3">{r.accuracy != null ? `${Number(r.accuracy).toFixed(2)}%` : "—"}</td>
                  <td className="p-3">
                    <Select value={r.status} onValueChange={(v) => setStatus(r.id, v)}>
                      <SelectTrigger className="w-36 capitalize">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s} className="capitalize">
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    No signups yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}