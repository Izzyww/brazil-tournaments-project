import { useState } from "react";
import { Loader2, Search, Plus, ChevronDown } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { MODS, modToArray, computeModdedAttrs, SKILLSETS } from "@/lib/poolConstants";
import PoolSelect from "@/components/PoolSelect";
import MapCard from "./MapCard";

const MOD_OPTIONS = MODS.map((m) => ({ value: m, label: m }));
const SKILLSET_OPTIONS = [
  { value: "", label: "— Inbox —" },
  ...SKILLSETS.map((s) => ({ value: s, label: s })),
];

// Inline form: type a beatmap id, pick a mod, fetch a live preview (with mod SR
// + full modded attributes), then save it — as a suggestion (no slot) or into a
// skillset slot. `expanded` renders it open by default (used in the spreadsheet).
export default function BeatmapPicker({ skillset, suggestorName, suggestorId, onSave, defaultMod = "NM", expanded = false }) {
  const { session } = useOsuAuth();
  const [open, setOpen] = useState(expanded);
  const [beatmapId, setBeatmapId] = useState("");
  const [mod, setMod] = useState(defaultMod);
  const [pickedSkillset, setPickedSkillset] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchPreview = async () => {
    const id = beatmapId.replace(/\D/g, "");
    if (!id) return;
    setLoading(true);
    setError(null);
    setPreview(null);
    try {
      const res = await base44.functions.invoke("osu_api", {
        action: "beatmap",
        beatmap_id: id,
        mods: modToArray(mod),
        access_token: session?.access_token,
      });
      const bm = res.data;
      const baseAttrs = bm.base_attrs || {};
      const modded = computeModdedAttrs({ ...baseAttrs, base_sr: bm.base_sr }, modToArray(mod), bm.modded_sr);
      setPreview({ ...bm, modded_attrs: modded, mod });
    } catch (e) {
      setError(e?.response?.data?.error || "Falha ao buscar beatmap.");
    } finally {
      setLoading(false);
    }
  };

  const save = async (toSlot) => {
    if (!preview) return;
    setSaving(true);
    try {
      const effSkillset = skillset || pickedSkillset || "";
      const modded = preview.modded_attrs;
      await onSave({
        beatmap_id: preview.beatmap_id,
        title: preview.title,
        artist: preview.artist,
        version: preview.version,
        mod,
        base_sr: preview.base_sr,
        modded_sr: preview.modded_sr,
        cached_attrs: preview.base_attrs,
        modded_attrs: modded,
        disallowed: preview.disallowed,
        skillset: effSkillset,
        slot: toSlot ? `${(effSkillset || "MAP").replace(/\s/g, "")}1` : "",
        weights: effSkillset ? { [effSkillset]: 1 } : {},
        notes: "",
        suggestor_name: suggestorName || "",
        suggestor_id: suggestorId || "",
      });
      setPreview(null);
      setBeatmapId("");
      setPickedSkillset("");
    } catch (e) {
      setError(e?.response?.data?.error || "Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card/60">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <span className="text-sm font-semibold">
          Adicionar beatmap {skillset ? `ao slot ${skillset}` : "(sugestão)"}
        </span>
        <ChevronDown className={"h-4 w-4 text-muted-foreground transition-transform " + (open ? "rotate-180" : "")} />
      </button>

      {open && (
        <div className="space-y-3 border-t border-border p-4">
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label className="text-[11px] text-muted-foreground">Beatmap ID</label>
              <input
                value={beatmapId}
                onChange={(e) => setBeatmapId(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchPreview()}
                placeholder="4864424"
                className="mt-0.5 w-36 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground">Mod</label>
              <PoolSelect
                value={mod}
                onChange={(v) => {
                  setMod(v);
                  setPreview(null);
                }}
                options={MOD_OPTIONS}
                className="mt-0.5 w-28"
                size="sm"
              />
            </div>
            {!skillset && (
              <div>
                <label className="text-[11px] text-muted-foreground">Skillset</label>
                <PoolSelect
                  value={pickedSkillset}
                  onChange={setPickedSkillset}
                  options={SKILLSET_OPTIONS}
                  placeholder="— Inbox —"
                  className="mt-0.5 w-40"
                  size="sm"
                />
              </div>
            )}
            <button
              onClick={fetchPreview}
              disabled={loading || !beatmapId}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium hover:bg-secondary disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Buscar
            </button>
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          {preview && (
            <div className="space-y-2">
              <MapCard map={preview} compact />
              <div className="flex items-center gap-1.5">
                {skillset && (
                  <button
                    onClick={() => save(true)}
                    disabled={saving}
                    className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" /> Salvar no slot {skillset}
                  </button>
                )}
                <button
                  onClick={() => save(false)}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" /> Salvar como sugestão
                </button>
                <button
                  onClick={() => setPreview(null)}
                  className="ml-auto text-xs text-muted-foreground hover:text-foreground"
                >
                  cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}