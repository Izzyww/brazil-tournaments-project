import { useRef, useState } from "react";
import { Loader2, Upload, Check, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { formatScore, formatAcc } from "@/lib/danFormat";

// Per-map .osr replay uploader. The replay is uploaded to storage, then handed
// to the dan_score_submit backend function, which parses it server-side and
// derives score/acc/FC/mods from the binary — so the player can't type values.
export default function DanReplayUpload({ map, dan, pool, myScore, onSaved, session }) {
  const inputRef = useRef(null);
  const [state, setState] = useState("idle"); // idle | working | done | error
  const [error, setError] = useState("");

  if (!session?.osu_user_id) return null;

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".osr")) {
      setError("Selecione um arquivo .osr");
      setState("error");
      return;
    }
    setState("working");
    setError("");
    try {
      const up = await base44.integrations.Core.UploadFile({ file });
      const res = await base44.functions.invoke("dan_score_submit", {
        access_token: session.access_token,
        dan_id: dan.id,
        mappool_id: pool.id,
        pool_map_id: map.id,
        replay_url: up.file_url,
      });
      const err = res?.data?.error || res?.error;
      if (err) throw new Error(err);
      setState("done");
      await onSaved?.();
      setTimeout(() => setState("idle"), 1800);
    } catch (e) {
      setError(e?.response?.data?.error || e?.message || "Falha ao enviar replay");
      setState("error");
    }
  };

  const busy = state === "working";
  const Icon = state === "working" ? Loader2
    : state === "done" ? Check
    : state === "error" ? AlertCircle
    : Upload;

  return (
    <div className="flex flex-col items-end gap-1">
      {myScore?.score != null && (
        <div className="text-[11px] font-mono text-muted-foreground">
          {formatScore(myScore.score)}
          {myScore.accuracy != null ? ` · ${formatAcc(myScore.accuracy)}` : ""}
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".osr"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) handleFile(f);
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        title={error || "Enviar replay (.osr)"}
        className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium hover:bg-secondary disabled:opacity-60"
      >
        <Icon className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""} ${state === "done" ? "text-emerald-500" : state === "error" ? "text-destructive" : ""}`} />
        {state === "done" ? "Salvo" : state === "error" ? ".osr" : ".osr"}
      </button>
    </div>
  );
}