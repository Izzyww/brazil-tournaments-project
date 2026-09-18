import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowUpRight, Loader2 } from "lucide-react";
import LatestNewsFeatured from "@/components/home/LatestNewsFeatured";
import LatestNewsList from "@/components/home/LatestNewsList";

// Home news section: "/ 01 — ATUALIZAÇÕES" header, featured latest post on the
// left and numbered secondary headlines on the right; full archive on /news.
export default function HomeLatestNews() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.NewsPost
      .list("-publish_date", 4)
      .then((d) => {
        const list = Array.isArray(d) ? d : d?.items || [];
        setPosts(list);
      })
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, []);

  const featured = posts[0] || null;
  const rest = posts.slice(1, 3);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
        / 01 — Atualizações
      </p>
      <div className="mt-2 flex items-end justify-between gap-4">
        <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
          Últimas notícias.
          <span className="ml-3 inline-block h-3 w-3 bg-[#ff66aa]" aria-hidden="true" />
        </h2>
        <Link
          to="/news"
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary transition-opacity hover:opacity-80"
        >
          Ver todas
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : featured ? (
          <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
            <LatestNewsFeatured post={featured} />
            {rest.length > 0 && <LatestNewsList posts={rest} />}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Nenhuma notícia ainda.
          </div>
        )}
      </div>
    </section>
  );
}