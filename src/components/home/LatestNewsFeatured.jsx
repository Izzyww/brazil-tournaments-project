import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Image } from "@/components/ui/image";
import { categoryLabel, formatBadgeDate, formatMetaDate } from "@/components/home/latestNewsFormat";

// Wide featured news card — latest post, image on top, content below.
export default function LatestNewsFeatured({ post }) {
  return (
    <Link
      to={`/news?post=${encodeURIComponent(post.id)}`}
      className="group block overflow-hidden rounded-2xl border border-border transition-colors hover:border-primary/40"
    >
      {post.image_url ? (
        <div className="relative">
          <Image
            src={post.image_url}
            alt={post.title}
            fittingType="fill"
            className="h-64 w-full sm:h-80"
          />
          <span className="absolute right-4 top-4 rounded-md bg-background/80 px-2.5 py-1 text-xs font-semibold tracking-wide text-muted-foreground backdrop-blur">
            {formatBadgeDate(post.publish_date)}
          </span>
        </div>
      ) : (
        <div className="relative h-64 w-full bg-gradient-to-br from-primary/20 via-accent/10 to-secondary sm:h-80">
          <span className="absolute right-4 top-4 rounded-md bg-background/80 px-2.5 py-1 text-xs font-semibold tracking-wide text-muted-foreground backdrop-blur">
            {formatBadgeDate(post.publish_date)}
          </span>
        </div>
      )}
      <div className="bg-card p-6 sm:p-8">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {categoryLabel(post.category)} · {formatMetaDate(post.publish_date)}
        </p>
        <h3 className="mt-2 font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
          {post.title}
        </h3>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
          Ler mais
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </Link>
  );
}