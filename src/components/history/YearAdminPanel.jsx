import { useState, useEffect } from "react";
import ImageDropInput from "@/components/admin/ImageDropInput";
import StandingBuilder from "@/components/admin/StandingBuilder";
import { Plus, Trash2, Loader2, Star, Pencil } from "lucide-react";

const ROUND_OPTIONS = [
  "Group Stage",
  "Round of 32",
  "Round of 16",
  "Quarterfinals",
  "Semifinals",
  "Finals",
  "Grand Finals",
];

export default function YearAdminPanel({ editionId, year, roster, roundVideos, commentary, api, reload }) {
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
  const [rvTitle, setRvTitle] = useState("");
  const [savingRv, setSavingRv] = useState(false);

  const [commUser, setCommUser] = useState("");
  const [commText, setCommText] = useState("");
  const [savingComm, setSavingComm] = useState(false);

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
    if (!rvId) {
      alert("Informe o YouTube video id.");
      return;
    }
    setSavingRv(true);
    try {
      await api("saveRoundVideo", {
        edition: String(editionId),
        round: rvRound,
        video_id: rvId,
        title: rvTitle,
      });
      setRvId("");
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
                    <span className="truncate text-muted-foreground">{v.title || v.video_id}</span>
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
        </div>
      )}
    </div>
  );
}