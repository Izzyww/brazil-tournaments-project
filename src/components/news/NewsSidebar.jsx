import { ChevronDown } from "lucide-react";

const MONTHS_PT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export default function NewsSidebar({
  posts,
  selectedYear,
  selectedMonth,
  onSelectYear,
  onSelectMonth,
}) {
  const years = [...new Set(posts.map((p) => new Date(p.publish_date).getFullYear()))].sort(
    (a, b) => b - a
  );
  const yearPosts = posts.filter(
    (p) => new Date(p.publish_date).getFullYear() === selectedYear
  );
  const monthsWithPosts = [...new Set(yearPosts.map((p) => new Date(p.publish_date).getMonth()))].sort(
    (a, b) => b - a
  );

  return (
    <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Ano
        </h3>
        <div className="grid grid-cols-4 gap-1.5">
          {years.map((y) => (
            <button
              key={y}
              onClick={() => onSelectYear(y)}
              className={`rounded-md px-2 py-1.5 text-sm font-medium transition-colors ${
                y === selectedYear
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-secondary"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-2">
        {monthsWithPosts.map((m) => {
          const expanded = m === selectedMonth;
          const titles = yearPosts
            .filter((p) => new Date(p.publish_date).getMonth() === m)
            .sort((a, b) => new Date(b.publish_date) - new Date(a.publish_date));
          return (
            <div key={m} className="rounded-lg">
              <button
                onClick={() => onSelectMonth(m)}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary"
              >
                <span className="lowercase">
                  {MONTHS_PT[m]} {selectedYear}
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
                />
              </button>
              {expanded && (
                <ul className="mb-2 ml-3 mt-1 space-y-0.5 border-l border-border pl-3">
                  {titles.map((t) => (
                    <li
                      key={t.id}
                      className="py-1.5 text-sm leading-snug text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {t.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}