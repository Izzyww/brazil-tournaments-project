import { Play } from "lucide-react";

export default function MomentsGrid({ clips = [] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {clips.map((c) => (
        <a
          key={c.youtubeId}
          href={`https://www.youtube.com/watch?v=${c.youtubeId}`}
          target="_blank"
          rel="noreferrer"
          className="group relative block overflow-hidden rounded-2xl border border-border bg-card/60 backdrop-blur-md transition-colors hover:border-primary/50"
        >
          <div className="relative aspect-video overflow-hidden bg-secondary">
            {c.youtubeId ? (
              <img
                src={`https://i.ytimg.com/vi/${c.youtubeId}/hqdefault.jpg`}
                alt={c.title}
                loading="lazy"
                className="h-full w-full scale-105 object-cover opacity-70 blur-[1px] transition-all duration-500 group-hover:scale-110 group-hover:opacity-90 group-hover:blur-0"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-secondary to-muted" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-background/20 to-transparent" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background/70 backdrop-blur transition-transform group-hover:scale-110">
                <Play className="h-5 w-5 fill-primary text-primary" />
              </span>
            </div>
          </div>
          <div className="p-3">
            {c.label && (
              <div className="text-[10px] font-semibold uppercase tracking-widest text-primary">{c.label}</div>
            )}
            <div className="mt-1 line-clamp-2 text-sm font-medium leading-snug">{c.title}</div>
          </div>
        </a>
      ))}
    </div>
  );
}