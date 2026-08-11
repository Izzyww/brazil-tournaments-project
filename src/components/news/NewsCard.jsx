import { Image } from "@/components/ui/image";
import { User } from "lucide-react";

const MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

function formatDate(d) {
  const date = new Date(d);
  return `${date.getDate()} DE ${MONTHS[date.getMonth()]} DE ${date.getFullYear()}`;
}

export default function NewsCard({ post }) {
  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/40">
      {post.image_url && (
        <div className="relative">
          <Image
            src={post.image_url}
            alt={post.title}
            fittingType="fill"
            className="h-56 w-full sm:h-64"
          />
          <span className="absolute right-3 top-3 rounded-md bg-background/80 px-2 py-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground backdrop-blur">
            {formatDate(post.publish_date)}
          </span>
        </div>
      )}
      <div className="p-5 sm:p-6">
        <h2 className="font-heading text-xl font-extrabold tracking-tight sm:text-2xl">
          {post.title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          {post.body}
        </p>
        <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <User className="h-3.5 w-3.5" /> por {post.author || "Equipe BR OWC"}
        </div>
      </div>
    </article>
  );
}