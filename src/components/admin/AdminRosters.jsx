import { useEffect, useState } from "react";
import { Image } from "@/components/ui/image";
import ImageDropInput from "@/components/admin/ImageDropInput";
import StandingBuilder from "@/components/admin/StandingBuilder";
import { Plus, Pencil, Trash2, X, Loader2, ChevronDown } from "lucide-react";

export default function AdminRosters({ api }) {
  const [editions, setEditions] = useState(null);
  const [players, setPlayers] = useState([]);
  const [editor, setEditor] = useState(null);
  const [year, setYear] = useState("");
  const [banner, setBanner] = useState("");
  const [standing, setStanding] = useState({ placement: "", result_label: "", ongoing: false });
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [osuId, setOsuId] = useState("");
  const [reserve, setReserve] = useState(false);
  const [adding, setAdding] = useState(false);

  const load = async () => {
    try {
      const [e, p] = await Promise.all([api("listEditions"), api("listRosters")]);
      setEditions(e.data?.rows || []);
      setPlayers(p.data?.rows || []);
    } catch {
      setEditions([]);
      setPlayers([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditor({});
    setYear("");
    setBanner("");
    setStanding({ placement: "", result_label: "", ongoing: false });
    setDescription("");
  };

  const openEdit = (t) => {
    setEditor(t);
    setYear(String(t.year));
    setBanner(t.banner_url || "");
    setStanding({
      placement: t.placement || "",
      result_label: t.result_label || "",
      ongoing: !!t.ongoing,
    });
    setDescription(t.description || "");
    setExpanded(t.id);
    setOsuId("");
    setReserve(false);
  };

  const close = () => setEditor(null);

  const submitEdition = async () => {
    if (!year) {
      alert("Informe o ano.");
      return;
    }
    setSaving(true);
    try {
      if (editor?.id) {
        await api("updateEdition", {
          id: editor.id,
          year: Number(year),
          banner_url: banner,
          placement: standing.placement,
          result_label: standing.result_label,
          ongoing: standing.ongoing,
          description,
        });
      } else {
        await api("createEdition", {
          year: Number(year),
          banner_url: banner,
          placement: standing.placement,
          result_label: standing.result_label,
          ongoing: standing.ongoing,
          description,
        });
      }
      close();
      load();
    } catch {
      alert("Falha ao salvar a edição.");
    } finally {
      setSaving(false);
    }
  };

  const removeEdition = async (t) => {
    if (!window.confirm(`Excluir a edição ${t.year}? Isso remove também os jogadores dela.`)) return;
    try {
      await api("deleteEdition", { id: t.id, year: t.year });
      load();
    } catch {
      /* ignore */
    }
  };

  const toggleExpand = (t) => {
    const open = expanded === t.id;
    setExpanded(open ? null : t.id);
    setOsuId("");
    setReserve(false);
  };

  const addPlayer = async (t) => {
    if (!osuId) {
      alert("Informe o osu! user id.");
      return;
    }
    setAdding(true);
    try {
      await api("addRosterByOsuId", { osu_id: osuId, year: t.year, reserve });
      setOsuId("");
      setReserve(false);
      load();
    } catch {
      alert("Não foi possível buscar esse perfil no osu!.");
    } finally {
      setAdding(false);
    }
  };

  const removePlayer = async (p) => {
    try {
      await api("removeRoster", { id: p.id });
      load();
    } catch {
      /* ignore */
    }
  };

  const playersOf = (t) => players.filter((p) => String(p.edition) === String(t.year));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-lg font-extrabold tracking-tight">Rosters</h2>
        {!editor && (
          <button
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            <Plus className="h-4 w-4" /> Nova edição
          </button>
        )}
      </div>

      {editor && (
        <div className="rounded-2xl border border-border bg-card/60 p-5 backdrop-blur">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-heading font-bold">
              {editor.id ? `Editar edição ${year}` : "Nova edição"}
            </h3>
            <button
              onClick={close}
              className="rounded-md p-1 text-muted-foreground hover:text-foreground"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4">
            <div>
              <label className="text-xs text-muted-foreground">Ano</label>
              <input
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2026"
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Banner</label>
              <div className="mt-1">
                <ImageDropInput value={banner} onChange={setBanner} label="Banner da edição" />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Standing</label>
              <div className="mt-1">
                <StandingBuilder value={standing} onChange={setStanding} />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Descrição (opcional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={submitEdition}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Salvar edição
              </button>
              <button
                onClick={close}
                className="rounded-md border border-border px-4 py-2 text-sm font-medium"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {editions === null ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : editions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          Nenhuma edição cadastrada pelo admin ainda.
        </p>
      ) : (
        <div className="space-y-3">
          {editions.map((t) => {
            const ps = playersOf(t);
            const open = expanded === t.id;
            return (
              <div key={t.id} className="rounded-2xl border border-border bg-card/60 backdrop-blur">
                <div className="flex items-center gap-4 p-3">
                  <div className="h-14 w-24 shrink-0 overflow-hidden rounded-md border border-border bg-secondary">
                    {t.banner_url && (
                      <Image src={t.banner_url} alt="" className="h-full w-full" fittingType="fill" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-heading text-base font-extrabold">{t.year}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {t.ongoing
                        ? "Em andamento"
                        : t.placement
                        ? `${t.placement}${t.result_label ? ` · ${t.result_label}` : ""}`
                        : "Sem standing"}{" "}
                      · {ps.length} jogadores
                    </div>
                  </div>
                  <button
                    onClick={() => openEdit(t)}
                    className="rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                    aria-label="Editar"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => removeEdition(t)}
                    className="rounded-md p-1.5 text-muted-foreground hover:text-destructive"
                    aria-label="Excluir"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => toggleExpand(t)}
                    className="rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                    aria-label="Expandir"
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>
                {open && (
                  <div className="border-t border-border p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={osuId}
                        onChange={(e) => setOsuId(e.target.value)}
                        placeholder="osu! user id"
                        className="w-40 rounded-md border border-input bg-background px-3 py-2 text-sm"
                      />
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={reserve}
                          onChange={(e) => setReserve(e.target.checked)}
                        />
                        Reserva
                      </label>
                      <button
                        onClick={() => addPlayer(t)}
                        disabled={adding}
                        className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                      >
                        {adding ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}{" "}
                        Adicionar
                      </button>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                      {ps.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center gap-2 rounded-md border border-border bg-background/60 p-2"
                        >
                          {p.avatar_url && (
                            <Image
                              src={p.avatar_url}
                              alt=""
                              className="h-7 w-7 shrink-0 rounded-full"
                              fittingType="fill"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-medium">
                              {p.username}
                              {p.reserve ? " (reserva)" : ""}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {p.global_rank ? `#${p.global_rank}` : "—"}
                            </div>
                          </div>
                          <button
                            onClick={() => removePlayer(p)}
                            className="text-muted-foreground hover:text-destructive"
                            aria-label="Remover"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                      {ps.length === 0 && (
                        <div className="col-span-full text-xs text-muted-foreground">
                          Nenhum jogador. Adicione pelo osu! id.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}