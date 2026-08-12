import { useEffect, useState } from "react";
import { Volume2, Volume1, VolumeX, Pause, Play, X } from "lucide-react";
import { subscribeAudio, getAudioState, setVolume, toggleAudio, stopAudio } from "@/components/pool/PlayableBanner";

// Floating audio control bar that appears at the bottom-right whenever a
// preview is loaded. Volume starts at 50% (set in PlayableBanner.ensureAudio)
// and is adjustable via the slider.
export default function AudioBar() {
  const [state, setState] = useState(getAudioState);

  useEffect(() => {
    return subscribeAudio(() => setState(getAudioState()));
  }, []);

  if (!state.src) return null;

  const VolIcon = state.volume === 0 ? VolumeX : state.volume < 0.5 ? Volume1 : Volume2;
  const mapTitle = state.map?.title || state.map?.version || "Preview";

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex max-w-[20rem] items-center gap-3 rounded-2xl border border-border bg-card/95 px-3 py-2.5 shadow-2xl backdrop-blur-xl">
      <button
        type="button"
        onClick={toggleAudio}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105"
        title={state.playing ? "Pausar" : "Tocar"}
      >
        {state.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>

      <div className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-xs font-medium text-foreground">{mapTitle}</span>
        <div className="flex items-center gap-2">
          <VolIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={state.volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="audio-bar-range h-1.5 w-24 cursor-pointer appearance-none rounded-full bg-muted"
            title="Volume"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={stopAudio}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        title="Fechar"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}