import { useEffect, useRef } from "react";

// Muted YouTube background. Loads the IFrame API once, mutes the player, and
// every `intervalMs` ms seeks to a random timestamp inside [start, end] so the
// background constantly "cuts" between moments. The parent applies blur/scale
// via `className`; the iframe itself is sized to overflow + cover.
let apiPromise = null;
function loadYouTubeApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    if (window.YT && window.YT.Player) return resolve();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === "function") prev();
      resolve();
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(tag);
    }
  });
  return apiPromise;
}

export default function YouTubeBackground({
  videoId,
  start = 23,
  end = 97,
  intervalMs = 3000,
  className = "",
}) {
  const mountRef = useRef(null);
  const playerRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const pickTime = () => start + Math.random() * (end - start);

    const build = () => {
      if (cancelled || !mountRef.current || !window.YT?.Player) return;
      playerRef.current = new window.YT.Player(mountRef.current, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          showinfo: 0,
          rel: 0,
          loop: 1,
          playlist: videoId,
          modestbranding: 1,
          playsinline: 1,
          disablekb: 1,
          start,
          end,
        },
        events: {
          onReady: (e) => {
            e.target.mute();
            e.target.seekTo(pickTime(), true);
            e.target.playVideo();
            intervalRef.current = setInterval(() => {
              e.target.seekTo(pickTime(), true);
            }, intervalMs);
          },
          onStateChange: (e) => {
            if (e.data === window.YT.PlayerState.ENDED) {
              e.target.seekTo(pickTime(), true);
              e.target.playVideo();
            }
          },
        },
      });
    };

    loadYouTubeApi().then(build);

    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
      try {
        playerRef.current?.destroy?.();
      } catch {
        /* ignore */
      }
    };
  }, [videoId, start, end, intervalMs]);

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`}>
      <div className="absolute left-1/2 top-1/2 aspect-video w-[200vw] max-w-none -translate-x-1/2 -translate-y-1/2">
        <div ref={mountRef} className="h-full w-full" />
      </div>
    </div>
  );
}