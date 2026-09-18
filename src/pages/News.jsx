import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import NewsCard from "@/components/news/NewsCard";
import NewsSidebar from "@/components/news/NewsSidebar";
import { Newspaper, Loader2 } from "lucide-react";

export default function News() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedPostId = searchParams.get("post");

  useEffect(() => {
    (async () => {
      try {
        const data = await base44.entities.NewsPost.list("-publish_date", 100);
        setPosts(data);
      } catch {
        setPosts([]);
      }
      setLoading(false);
    })();
  }, []);

  const years = useMemo(
    () => [...new Set(posts.map((p) => new Date(p.publish_date).getFullYear()))].sort((a, b) => b - a),
    [posts]
  );

  useEffect(() => {
    if (years.length && selectedYear == null) setSelectedYear(years[0]);
  }, [years, selectedYear]);

  const yearPosts = useMemo(
    () => posts.filter((p) => new Date(p.publish_date).getFullYear() === selectedYear),
    [posts, selectedYear]
  );

  const monthsWithPosts = useMemo(
    () =>
      [...new Set(yearPosts.map((p) => new Date(p.publish_date).getMonth()))].sort((a, b) => b - a),
    [yearPosts]
  );

  useEffect(() => {
    if (monthsWithPosts.length && (selectedMonth == null || !monthsWithPosts.includes(selectedMonth))) {
      setSelectedMonth(monthsWithPosts[0]);
    }
  }, [monthsWithPosts, selectedMonth]);

  const selectedPost = useMemo(
    () => posts.find((post) => post.id === selectedPostId) || null,
    [posts, selectedPostId]
  );

  useEffect(() => {
    if (!selectedPost) return;
    const date = new Date(selectedPost.publish_date);
    setSelectedYear(date.getFullYear());
    setSelectedMonth(date.getMonth());
  }, [selectedPost]);

  const feed = useMemo(
    () => selectedPost
      ? [selectedPost]
      : yearPosts
          .filter((p) => new Date(p.publish_date).getMonth() === selectedMonth)
          .sort((a, b) => new Date(b.publish_date) - new Date(a.publish_date)),
    [selectedPost, yearPosts, selectedMonth]
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex items-center gap-2">
          <Newspaper className="h-6 w-6 text-primary" />
          <h1 className="font-heading text-3xl font-extrabold tracking-tight">Notícias</h1>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
          <NewsSidebar
            posts={posts}
            selectedYear={selectedYear}
            selectedMonth={selectedMonth}
            onSelectYear={(year) => {
              setSearchParams({}, { replace: true });
              setSelectedYear(year);
            }}
            onSelectMonth={(month) => {
              setSearchParams({}, { replace: true });
              setSelectedMonth(month);
            }}
          />
          <div className="space-y-6">
            {loading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : feed.length ? (
              feed.map((p) => <NewsCard key={p.id} post={p} />)
            ) : (
              <p className="py-20 text-center text-muted-foreground">
                Nenhuma notícia neste mês.
              </p>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}