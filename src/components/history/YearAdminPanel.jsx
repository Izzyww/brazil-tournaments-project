import { useState, useEffect } from "react";
import ImageDropInput from "@/components/admin/ImageDropInput";
import StandingBuilder from "@/components/admin/StandingBuilder";
import { Plus, Trash2, Loader2, Star, Pencil, ExternalLink } from "lucide-react";

const flagEmoji = (code) => {
  if (!code || !/^[a-z]{2}$/i.test(code)) return "🏳️";
  return code.toUpperCase().replace(/./g, (c) => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65));
};

const ROUND_OPTIONS = [
  "Group Stage",
  "Round of 32",
  "Round of 16",
  "Quarterfinals",
  "Semifinals",
  "Finals",
  "Grand Finals",
];

export default function YearAdminPanel({ editionId, year, roster, roundVideos, commentary, matches, api, reload }) {
  const [open, setOpen] = useState(false);
  const [banner, setBanner] = useState(year?.banner_url || "");
  const [standing, setStanding] = useState({
    placement: year?.placement || "",
    result_label: year?.result_label || "",
    ongoing: !!year?.ongoing,
  });
  const [description, setDescription] = useState(year?.description || "");
  const [savingEdition, setSavingEdition] = useState(false);

  const [rvRound, setRvRound] = useState(ROUND_OPTIONS[0]);
  const [rvId, setRvId] = useState("");
  const [rvVodUrl, setRvVodUrl] = useState("");
  const [rvTitle, setRvTitle] = useState("");
  const [savingRv, setSavingRv] = useState(false);

  const [commUser, setCommUser] = useState("");
  const [commText, setCommText] = useState("");
  const [savingComm, setSavingComm] = useState(false);

  const [mRound, setMRound] = useState(ROUND_OPTIONS[0]);
  const [mOppName, setMOppName] = useState("");
  const [mOppCode, setMOppCode] = useState("");
  const [mScoreBr, setMScoreBr] = useState("");
  const [mScoreOpp, setMScoreOpp] = useState("");
  const [mMpId, setMMpId] = useState("");
  const [mEditId, setMEditId] = useState(null);
  const [savingM, setSavingM] = useState(false);

  const [featured, setFeatured] = useState(!!year?.featured);
  const [settingFeatured, setSettingFeatured] = useState(false);

  useEffect(() => {
    setBanner(year?.banner_url || "");
    setStanding({
      placement: year?.placement || "",
      result_label: year?.result_label || "",
      ongoing: !!year?.ongoing,
    });
    setDescription(year?.description || "");
    setFeatured(!!year?.featured);
  }, [year?.id]);

  const saveEdition = async () => {
    setSavingEdition(true);
    try {
      await api("upsertEdition", {
        year: Number(editionId),
        banner_url: banner,
        placement: standing.placement,
        result_label: standing.result_label,
        ongoing: standing.ongoing,
        description,
      });
      reload();
    } catch {
      alert("Falha ao salvar a edição.");
    } finally {
      setSavingEdition(false);
    }
  };

  const makeFeatured = async () => {
    setSettingFeatured(true);
    try {
      await api("setFeaturedEdition", { year: Number(editionId) });
      setFeatured(true);
      reload();
    } catch {
      alert("Falha ao definir destaque.");
    } finally {
      setSettingFeatured(false);
    }
  };

  const addRoundVideo = async () => {
    if (!rvId && !rvVodUrl) {
      alert("Informe o YouTube id ou a URL do VOD.");
      return;
    }
    setSavingRv(true);
    try {
      await api("saveRoundVideo", {
        edition: String(editionId),
        round: rvRound,
        video_id: rvId,
        vod_url: rvVodUrl,
        title: rvTitle,
      });
      setRvId("");
      setRvVodUrl("");
      setRvTitle("");
      reload();
    } catch {
      alert("Falha ao salvar vídeo.");
    } finally {
      setSavingRv(false);
    }
  };

  const removeRoundVideo = async (id) => {
    try {
      await api("deleteRoundVideo", { id });
      reload();
    } catch {}
  };

  const addCommentary = async () => {
    if (!commUser || !commText) {
      alert("Selecione um jogador e escreva o depoimento.");
      return;
    }
    const player = roster.find((p) => p.username === commUser);
    setSavingComm(true);
    try {
      await api("saveCommentary", {
        edition: String(editionId),
        username: commUser,
        avatar_url: player?.avatar_url || null,
        text: commText,
      });
      setCommUser("");
      setCommText("");
      reload();
    } catch {
      alert("Falha ao salvar depoimento.");
    } finally {
      setSavingComm(false);
    }
  };

  const removeCommentary = async (id) => {
    try {
      await api("deleteCommentary", { id });
      reload();
    } catch {}
  };

  const resetMatchForm = () => {
    setMRound(ROUND_OPTIONS[0]);
    setMOppName("");
    setMOppCode("");
    setMScoreBr("");
    setMScoreOpp("");
    setMMpId("");
    setMEditId(null);
  };

  const editMatch = (m) => {
    setMEditId(m.id);
    setMRound(m.round || ROUND_OPTIONS[0]);
    setMOppName(m.opponent_name || "");
    setMOppCode(m.opponent_code || "");
    setMScoreBr(m.score_br != null ? String(m.score_br) : "");
    setMScoreOpp(m.score_opp != null ? String(m.score_opp) : "");
    setMMpId(m.mp_id || "");
  };

  const saveMatch = async () => {
    if (!mOppName) {
      alert("Informe o adversário.");
      return;
    }
    setSavingM(true);
    try {
      await api("saveMatch", {
        id: mEditId || undefined,
        edition: String(editionId),
        round: mRound,
        opponent_name: mOppName,
        opponent_code: mOppCode,
        score_br: mScoreBr === "" ? null : Number(mScoreBr),
        score_opp: mScoreOpp === "" ? null : Number(mScoreOpp),
        mp_id: mMpId,
        order: (matches || []).filter((x) => x.round === mRound).length,
      });
      resetMatchForm();
      reload();
    } catch {
      alert("Falha ao salvar partida.");
    } finally {
      setSavingM(false);
    }
  };

  const removeMatch = async (id) => {
    try {
      await api("deleteMatch", { id });
      reload();
    } catch {}
  };

  return (
    <div className="rounded-2xl border border-primary/40 bg-card/80 p-4 backdrop-blur">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="inline-flex items-center gap-2 font-heading text-sm font-extrabold text-primary">
          <Pencil className="h-4 w-4" /> Modo edição — {editionId}
        </span>
        <span className="text-xs text-muted-foreground">{open ? "Recolher" : "Editar"}</span>
      </button>

      {open && (
        <div className="mt-4 space-y-6">
          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Banner &amp; Standing
            </h4>
            <ImageDropInput value={banner} onChange={setBanner} label="Banner da edição" />
            <StandingBuilder value={standing} onChange={setStanding} />
            <div>
              <label className="text-xs text-muted-foreground">Descrição (opcional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <button
              onClick={saveEdition}
              disabled={savingEdition}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {savingEdition && <Loader2 className="h-4 w-4 animate-spin" />} Salvar edição
            </button>
          </section>

          <section className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Ano em destaque
            </h4>
            <button
              onClick={makeFeatured}
              disabled={settingFeatured}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm font-medium disabled:opacity-60"
            >
              {settingFeatured ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Star className={`h-4 w-4 ${featured ? "fill-primary text-primary" : ""}`} />
              )}
              {featured ? "Destacado na home" : "Definir como ano em destaque"}
            </button>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Vídeos das rodadas
            </h4>
            {roundVideos.length > 0 && (
              <div className="space-y-2">
                {roundVideos.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center gap-2 rounded-md border border-border bg-background/60 px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{v.round}</span>
                    <span className="truncate text-muted-foreground">{v.title || v.vod_url || v.video_id}</span>
                    <button
                      onClick={() => removeRoundVideo(v.id)}
                      className="ml-auto text-muted-foreground hover:text-destructive"
                      aria-label="Remover"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label className="text-xs text-muted-foreground">Rodada</label>
                <select
                  value={rvRound}
                  onChange={(e) => setRvRound(e.target.value)}
                  className="mt-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {ROUND_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">YouTube id</label>
                <input
                  value={rvId}
                  onChange={(e) => setRvId(e.target.value)}
                  placeholder="dQw4w9WgXcQ"
                  className="mt-1 w-44 rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">VOD URL (Twitch/YouTube)</label>
                <input
                  value={rvVodUrl}
                  onChange={(e) => setRvVodUrl(e.target.value)}
                  placeholder="https://www.twitch.tv/videos/…"
                  className="mt-1 w-56 rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Título (opcional)</label>
                <input
                  value={rvTitle}
                  onChange={(e) => setRvTitle(e.target.value)}
                  className="mt-1 w-56 rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <button
                onClick={addRoundVideo}
                disabled={savingRv}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {savingRv ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{" "}
                Adicionar
              </button>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Vozes do elenco
            </h4>
            {commentary.length > 0 && (
              <div className="space-y-2">
                {commentary.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start gap-2 rounded-md border border-border bg-background/60 px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{c.username}</span>
                    <span className="truncate text-muted-foreground">“{c.text}”</span>
                    <button
                      onClick={() => removeCommentary(c.id)}
                      className="ml-auto text-muted-foreground hover:text-destructive"
                      aria-label="Remover"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-2">
              <div>
                <label className="text-xs text-muted-foreground">Jogador do elenco</label>
                <select
                  value={commUser}
                  onChange={(e) => setCommUser(e.target.value)}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Selecione…</option>
                  {roster.map((p) => (
                    <option key={p.id} value={p.username}>
                      {p.username}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Depoimento</label>
                <textarea
                  value={commText}
                  onChange={(e) => setCommText(e.target.value)}
                  rows={2}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <button
                onClick={addCommentary}
                disabled={savingComm}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {savingComm ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{" "}
                Adicionar depoimento
              </button>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Partidas (MPs)
            </h4>
            {matches && matches.length > 0 && (
              <div className="space-y-2">
                {matches.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-2 rounded-md border border-border bg-background/60 px-3 py-2 text-sm"
                  >
                    <span className="text-lg leading-none">{flagEmoji(m.opponent_code)}</span>
                    <span className="font-medium">{m.opponent_name}</span>
                    <span className="text-xs text-muted-foreground">{m.round}</span>
                    <span className="font-mono text-xs">{m.score_br ?? 0} - {m.score_opp ?? 0}</span>
                    {m.mp_id && (
                      <a
                        href={`https://osu.ppy.sh/community/matches/${m.mp_id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-muted-foreground hover:text-primary"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      onClick={() => editMatch(m)}
                      className="ml-auto text-muted-foreground hover:text-foreground"
                      aria-label="Editar"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => removeMatch(m.id)}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label="Remover"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="text-xs text-muted-foreground">Rodada</label>
                <select
                  value={mRound}
                  onChange={(e) => setMRound(e.target.value)}
                  className="mt-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {ROUND_OPTIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Adversário</label>
                <input
                  value={mOppName}
                  onChange={(e) => setMOppName(e.target.value)}
                  placeholder="Germany"
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Código (ISO-2)</label>
                <input
                  value={mOppCode}
                  onChange={(e) => setMOppCode(e.target.value)}
                  placeholder="DE"
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Placar Brasil</label>
                <input
                  type="number"
                  value={mScoreBr}
                  onChange={(e) => setMScoreBr(e.target.value)}
                  placeholder="4"
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Placar Adversário</label>
                <input
                  type="number"
                  value={mScoreOpp}
                  onChange={(e) => setMScoreOpp(e.target.value)}
                  placeholder="1"
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">MP id (osu! match)</label>
                <input
                  value={mMpId}
                  onChange={(e) => setMMpId(e.target.value)}
                  placeholder="123456789"
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={saveMatch}
                disabled={savingM}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {savingM ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{" "}
                {mEditId ? "Salvar partida" : "Adicionar partida"}
              </button>
              {mEditId && (
                <button
                  onClick={resetMatchForm}
                  className="rounded-md border border-border px-4 py-2 text-sm font-medium"
                >
                  Cancelar
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}