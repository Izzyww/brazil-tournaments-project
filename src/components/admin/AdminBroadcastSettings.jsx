import { useState } from "react";
import { Tv, Swords, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { DEFAULT_MATCHES } from "@/components/home/homeBroadcastDefaults";

export default function AdminBroadcastSettings({ initialSettings, api, onSaved }) {
  const [osuliveChannel, setOsuliveChannel] = useState(
    initialSettings?.osulive_twitch_channel || "osulive"
  );
  const [scrimChannel, setScrimChannel] = useState(
    initialSettings?.scrim_twitch_channel || ""
  );
  const [matches, setMatches] = useState(
    Array.isArray(initialSettings?.home_matches) && initialSettings.home_matches.length > 0
      ? initialSettings.home_matches
      : DEFAULT_MATCHES
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  const updateMatch = (idx, patch) => {
    setMatches((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  const addMatch = () => {
    setMatches((prev) => [
      ...prev,
      {
        id: `match-${Date.now()}`,
        match_type: "scrim",
        label: "Nova Partida",
        subtitle: "Time B vs Time C",
        title: "Scrim — Time B vs Time C",
        stage: "Bootcamp",
        scheduled_date: "",
        date_label: "Fim de semana",
        time_label: "A definir",
        format: "Team VS (4v4)",
        teams_label: "Time B vs Time C",
        referee: "Staff OWC Brasil",
        description: "Partida do bootcamp OWC Brasil.",
      },
    ]);
  };

  const removeMatch = (idx) => {
    if (matches.length <= 1) return;
    setMatches((prev) => prev.filter((_, i) => i !== idx));
  };

  const saveBroadcast = async () => {
    setSaving(true);
    setSavedMsg("");
    try {
      await api("setSettings", {
        osulive_twitch_channel: osuliveChannel.trim() || "osulive",
        scrim_twitch_channel: scrimChannel.trim(),
        home_matches: matches,
      });
      setSavedMsg("Configurações salvas!");
      onSaved?.();
      setTimeout(() => setSavedMsg(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 rounded-2xl border border-border bg-card/60 p-6 backdrop-blur">
      <div>
        <div className="flex items-center gap-2">
          <Tv className="h-5 w-5 text-primary" />
          <h2 className="font-heading text-lg font-extrabold tracking-tight">
            Streams & Partidas da Página Inicial
          </h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure os canais da Twitch e as partidas exibidas nos quadrados da página inicial
          (Qualifiers e Scrims do Time B & Time C).
        </p>
      </div>

      {/* Twitch Channels */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Canal Oficial (osulive)
          </label>
          <input
            value={osuliveChannel}
            onChange={(e) => setOsuliveChannel(e.target.value)}
            placeholder="osulive"
            className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Canal de Scrims (Twitch user)
          </label>
          <input
            value={scrimChannel}
            onChange={(e) => setScrimChannel(e.target.value)}
            placeholder="ex: osubrazil (vazio = aviso de espera)"
            className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Matches List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Swords className="h-4 w-4 text-primary" />
            <span className="text-xs font-bold uppercase tracking-wider text-foreground">
              Partidas em Destaque (Matches)
            </span>
          </div>
          <button
            type="button"
            onClick={addMatch}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold hover:bg-secondary"
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar partida
          </button>
        </div>

        {matches.map((m, idx) => (
          <div
            key={m.id || idx}
            className="space-y-3 rounded-xl border border-border bg-background/60 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <select
                  value={m.match_type || "scrim"}
                  onChange={(e) => updateMatch(idx, { match_type: e.target.value })}
                  className="rounded-md border border-input bg-background px-2.5 py-1 text-xs font-semibold"
                >
                  <option value="qualifiers">Qualifiers</option>
                  <option value="scrim">Scrim (Time B vs C)</option>
                </select>
                <input
                  value={m.label || ""}
                  onChange={(e) => updateMatch(idx, { label: e.target.value })}
                  placeholder="Nome curto no quadrado (ex: Qualifiers)"
                  className="rounded-md border border-input bg-background px-2.5 py-1 text-xs font-semibold"
                />
              </div>
              {matches.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeMatch(idx)}
                  className="rounded p-1 text-muted-foreground hover:text-destructive"
                  title="Remover partida"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                value={m.title || ""}
                onChange={(e) => updateMatch(idx, { title: e.target.value })}
                placeholder="Título completo da partida"
                className="rounded-md border border-input bg-background px-2.5 py-1.5 text-xs sm:col-span-2"
              />
              <input
                value={m.stage || ""}
                onChange={(e) => updateMatch(idx, { stage: e.target.value })}
                placeholder="Fase (ex: Qualifiers Stage)"
                className="rounded-md border border-input bg-background px-2.5 py-1.5 text-xs"
              />
              <input
                value={m.format || ""}
                onChange={(e) => updateMatch(idx, { format: e.target.value })}
                placeholder="Formato (ex: Team VS 4v4)"
                className="rounded-md border border-input bg-background px-2.5 py-1.5 text-xs"
              />
              <input
                value={m.date_label || ""}
                onChange={(e) => updateMatch(idx, { date_label: e.target.value })}
                placeholder="Texto da data (ex: Sábado, 24/10)"
                className="rounded-md border border-input bg-background px-2.5 py-1.5 text-xs"
              />
              <input
                value={m.time_label || ""}
                onChange={(e) => updateMatch(idx, { time_label: e.target.value })}
                placeholder="Texto da hora (ex: 16:00 BRT)"
                className="rounded-md border border-input bg-background px-2.5 py-1.5 text-xs"
              />
              <textarea
                rows={2}
                value={m.description || ""}
                onChange={(e) => updateMatch(idx, { description: e.target.value })}
                placeholder="Descrição da partida exibida no painel..."
                className="rounded-md border border-input bg-background px-2.5 py-1.5 text-xs sm:col-span-2"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={saveBroadcast}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Salvar Streams & Partidas
        </button>
        {savedMsg && <span className="text-xs font-medium text-accent">{savedMsg}</span>}
      </div>
    </div>
  );
}