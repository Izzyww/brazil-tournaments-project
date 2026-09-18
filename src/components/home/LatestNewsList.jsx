import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { categoryLabel, formatMetaDate } from "@/components/home/latestNewsFormat";

// Numbered secondary headlines, separated by horizontal rules.
export default function LatestNewsList({ posts, startIndex = 2 }) {
  return (
    <div className="flex flex-col">
      {posts.map((post, i) => (
        <Link
          key={post.id}
          to={`/news?post=${encodeURIComponent(post.id)}`}
          className={`group flex items-center gap-5 py-6 ${
            i > 0 ? "border-t border-border" : ""
          } ${i === posts.length - 1 ? "border-b" : ""}`}
        >
          <span className="font-heading text-lg font-bold text-[#ff66aa]">
            {String(startIndex + i).padStart(2, "0")}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {categoryLabel(post.category)} · {formatMetaDate(post.publish_date)}
            </p>
            <h4 className="mt-1 text-base font-semibold leading-snug transition-colors group-hover:text-primary">
              {post.title}
            </h4>
          </div>
          <ArrowUpRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      ))}
    </div>
  );
}