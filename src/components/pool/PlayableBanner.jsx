import { useEffect, useState } from "react";
import { Play, Volume2 } from "lucide-react";
import { Image } from "@/components/ui/image";

// osu! beatmap preview audio lives at https://b.ppy.sh/preview/<beatmapset_id>.mp3
// A single shared Audio element is reused so only one preview plays at a time —
// clicking another banner stops the previous one automatically.

let audio = null;
let currentSrc = null;
const subs = new Set();
const emit = () => subs.forEach((fn) => fn());

function ensureAudio() {
  if (audio || typeof window === "undefined") return audio;
  audio = new Audio();
  audio.preload = "none";
  audio.addEventListener("ended", () => { currentSrc = null; emit(); });
  audio.addEventListener("pause", () => emit());
  audio.addEventListener("play", () => emit());
  return audio;
}

function beatmapsetFromCover(cover) {
  if (!cover) return null;
  const m = /beatmaps\/(\d+)\//.exec(cover);
  return m ? m[1] : null;
}

export default function PlayableBanner({ map, className = "h-9 w-16 rounded" }) {
  const cover = map.cover?.card || map.cover?.list || map.cover?.cover;
  const setId = beatmapsetFromCover(cover) || map.beatmapset_id;
  const previewUrl = setId ? `https://b.ppy.sh/preview/${setId}.mp3` : null;

  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const fn = () => {
      const isCurrent = currentSrc === previewUrl;
      setActive(isCurrent);
      setPlaying(isCurrent && audio && !audio.paused);
    };
    subs.add(fn);
    fn();
    return () => subs.delete(fn);
  }, [previewUrl]);

  const toggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!previewUrl) return;
    const a = ensureAudio();
    if (currentSrc === previewUrl) {
      if (a.paused) a.play().catch(() => {});
      else a.pause();
    } else {
      a.pause();
      a.src = previewUrl;
      currentSrc = previewUrl;
      a.play().catch(() => {});
      emit();
    }
  };

  const showOverlay = active || playing;

  return (
    <button
      type="button"
      onClick={toggle}
      title={previewUrl ? "Tocar preview do áudio" : "Preview indisponível"}
      className={
        "group relative shrink-0 overflow-hidden border border-border bg-secondary " +
        className
      }
    >
      {cover ? (
        <Image src={cover} alt="" className="h-full w-full object-cover" fittingType="fill" />
      ) : null}
      <span
        className={
          "absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity " +
          (showOverlay ? "opacity-100" : "opacity-0 group-hover:opacity-100")
        }
      >
        {playing ? (
          <Volume2 className="h-4 w-4 text-white" />
        ) : (
          <Play className="h-4 w-4 text-white" />
        )}
      </span>
    </button>
  );
}