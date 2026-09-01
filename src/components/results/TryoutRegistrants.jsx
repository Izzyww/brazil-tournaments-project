import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { aliasFor, identityKey, getEdition } from "@/lib/owcEditions";
import { isExcluded } from "@/lib/tryoutEligibility";
import { Link } from "react-router-dom";
import { Loader2, Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const EXCLUDED_TOOLTIP = "Player fora do range ou jogando apenas 4fun";

function editionLabel(p) {
  return getEdition(String(p.edition))?.label || String(p.year || p.edition);
}

export default function TryoutRegistrants() {
  const [rows, setRows] = useState(null);
  const [byKey, setByKey] = useState({});
  const [byUid, setByUid] = useState({});

  useEffect(() => {
    base44.entities.TryoutSignup
      .list("-created_date", 200)
      .then((d) => setRows(Array.isArray(d) ? d : d?.items || []))
      .catch(() => setRows([]));

    base44.entities.RosterPlayer
      .list("-year", 500)
      .then((d) => {
        const list = Array.isArray(d) ? d : d?.items || [];
        const keyMap = {};
        const uidMap = {};
        for (const p of list) {
          const label = editionLabel(p);
          const a = aliasFor(p.username);
          const k = identityKey(p);
          if (!keyMap[k]) keyMap[k] = new Set();
          keyMap[k].add(label);
          if (a?.user_id) {
            if (!uidMap[a.user_id]) uidMap[a.user_id] = new Set();
            uidMap[a.user_id].add(label);
          }
        }
        const freeze = (m) => {
          const o = {};
          for (const key of Object.keys(m)) o[key] = [...m[key]];
          return o;
        };
        setByKey(freeze(keyMap));
        setByUid(freeze(uidMap));
      })
      .catch(() => {
        setByKey({});
        setByUid({});
      });
  }, []);

  if (rows === null) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
        Nenhuma inscrição ainda. Clique em "Registrar" para ser o primeiro!
      </div>
    );
  }

  const sorted = [...rows].sort((a, b) => {
    if (a.global_rank == null && b.global_rank == null) return 0;
    if (a.global_rank == null) return 1;
    if (b.global_rank == null) return -1;
    return a.global_rank - b.global_rank;
  });

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {sorted.map((p) => {
        const uid = p.osu_user_id ? String(p.osu_user_id) : null;
        const tags =
          (uid && byUid[uid]) || byKey[identityKey({ username: p.username })] || [];
        const excluded = isExcluded(p);
        return (
          <Link
            key={p.id}
            to={`/player/${uid || encodeURIComponent(p.username)}`}
            className={`group flex flex-col items-center rounded-2xl border p-4 text-center backdrop-blur transition-colors hover:border-primary/40 hover:bg-card ${
              excluded
                ? "border-border/40 bg-secondary/20 grayscale opacity-60 hover:opacity-80"
                : "border-border bg-card/60 hover:bg-card"
            }`}
          >
            <div className={`h-16 w-16 overflow-hidden rounded-full border-2 transition-colors group-hover:border-primary/60 ${excluded ? "border-border/50" : "border-primary/30"}`}>
              {p.avatar_url ? (
                <Image src={p.avatar_url} alt={p.username} className="h-full w-full object-cover" fittingType="fill" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-secondary font-heading text-xl font-extrabold text-muted-foreground">
                  {(p.username || "?").charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center gap-1">
              <div className="max-w-full truncate font-heading text-sm font-extrabold leading-tight">
                {p.username}
              </div>
              {excluded && (
                <TooltipProvider delayDuration={150}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex shrink-0 cursor-help text-muted-foreground">
                        <Info className="h-3.5 w-3.5" />
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-[220px] text-center text-xs font-medium">
                      {EXCLUDED_TOOLTIP}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
              {uid ? `#${uid}` : "ID pendente"}
            </div>
            <div className="mt-1 font-mono text-sm font-bold tabular-nums text-primary">
              {p.global_rank ? `#${p.global_rank.toLocaleString()}` : "sem rank"}
            </div>
            {tags.length > 0 && (
              <div className="mt-2 flex flex-wrap justify-center gap-1">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                  >
                    OWC {t}
                  </span>
                ))}
              </div>
            )}
          </Link>
        );
      })}
    </div>
  );
}