import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { Newspaper, ArrowRight, Loader2 } from "lucide-react";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function formatDate(d) {
  const date = new Date(d);
  return `${date.getDate()} de ${MONTHS[date.getMonth()]} de ${date.getFullYear()}`;
}

// Single most-recent news post as a wide hero card — the landing page only
// teases the latest announcement; the full archive lives on /news.
export default function HomeLatestNews() {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.NewsPost
      .list("-publish_date", 1)
      .then((d) => {
        const list = Array.isArray(d) ? d : d?.items || [];
        setPost(list[0] || null);
      })
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="flex items-end justify-between">
        <div className="flex items-center gap-2">
          <Newspaper className="h-6 w-6 text-primary" />
          <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">News</h2>
        </div>
        <Link to="/news" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
          Ver todas
        </Link>
      </div>
      <div className="mt-3 h-px w-full bg-border" />

      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : post ? (
          <Link
            to="/news"
            className="group relative block overflow-hidden rounded-2xl border border-border"
          >
            {post.image_url ? (
              <Image
                src={post.image_url}
                alt={post.title}
                fittingType="fill"
                className="h-64 w-full sm:h-80"
              />
            ) : (
              <div className="h-64 w-full bg-gradient-to-br from-primary/20 via-accent/10 to-secondary sm:h-80" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/30 to-transparent" />
            <span className="absolute right-4 top-4 rounded-md bg-background/80 px-2.5 py-1 text-xs font-medium uppercase tracking-wide text-muted-foreground backdrop-blur">
              {formatDate(post.publish_date)}
            </span>
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <h3 className="font-heading text-2xl font-extrabold tracking-tight text-foreground drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-3xl">
                {post.title}
              </h3>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary">
                Ler mais <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Nenhuma notícia ainda.
          </div>
        )}
      </div>
    </section>
  );
}