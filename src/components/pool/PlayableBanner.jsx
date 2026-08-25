import { useEffect, useState } from "react";
import { Play, Volume2 } from "lucide-react";
import { Image } from "@/components/ui/image";

// osu! beatmap preview audio lives at https://b.ppy.sh/preview/<beatmapset_id>.mp3
// A single shared Audio element is reused so only one preview plays at a time —
// clicking another banner stops the previous one automatically.
// Volume starts at 50%; the floating AudioBar lets the user adjust it.

let audio = null;
let currentSrc = null;
let currentMap = null;
const subs = new Set();
const emit = () => subs.forEach((fn) => fn());

function ensureAudio() {
  if (audio || typeof window === "undefined") return audio;
  audio = new Audio();
  audio.preload = "none";
  audio.volume = 0.5;
  audio.addEventListener("ended", () => { currentSrc = null; currentMap = null; emit(); });
  audio.addEventListener("pause", () => emit());
  audio.addEventListener("play", () => emit());
  audio.addEventListener("volumechange", () => emit());
  return audio;
}

// Public subscription API for the floating AudioBar.
export function subscribeAudio(fn) {
  subs.add(fn);
  fn();
  return () => subs.delete(fn);
}

export function getAudioState() {
  const a = audio;
  return {
    src: currentSrc,
    playing: !!a && !a.paused && !!currentSrc,
    volume: a ? a.volume : 0.5,
    map: currentMap,
  };
}

export function setVolume(v) {
  const a = ensureAudio();
  a.volume = Math.max(0, Math.min(1, v));
  emit();
}

export function toggleAudio() {
  const a = audio;
  if (!a || !currentSrc) return;
  if (a.paused) a.play().catch(() => {});
  else a.pause();
}

export function stopAudio() {
  const a = audio;
  if (!a) return;
  a.pause();
  a.currentTime = 0;
  currentSrc = null;
  currentMap = null;
  emit();
}

function beatmapsetFromCover(cover) {
  if (!cover) return null;
  const m = /beatmaps\/(\d+)\//.exec(cover);
  return m ? m[1] : null;
}

export default function PlayableBanner({ map, className = "h-9 w-16 rounded", variant = "banner" }) {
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
      currentMap = map;
      a.play().catch(() => {});
      emit();
    }
  };

  const showOverlay = active || playing;

  if (variant === "play") {
    return (
      <button
        type="button"
        onClick={toggle}
        title={previewUrl ? "Tocar preview do áudio" : "Preview indisponível"}
        className={
          "inline-flex shrink-0 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/20 backdrop-blur-sm transition-colors hover:bg-black/60 " +
          className
        }
      >
        {playing ? <Volume2 className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-px" />}
      </button>
    );
  }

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