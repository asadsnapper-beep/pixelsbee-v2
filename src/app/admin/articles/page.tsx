"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { BookOpen, Search, Star, Trash2, RefreshCcw, Eye } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

type ArticleFilter = "published" | "draft" | "removed";

interface AdminArticle {
  id: string;
  title: string;
  slug: string;
  cover_image_url: string | null;
  article_type: string;
  status: string;
  featured: boolean;
  like_count: number;
  view_count: number;
  published_at: string | null;
  created_at: string;
  author: { full_name: string | null; username: string | null } | null;
}

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState<AdminArticle[]>([]);
  const [filter, setFilter] = useState<ArticleFilter>("published");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    let q = supabase
      .from("articles")
      .select("id, title, slug, cover_image_url, article_type, status, featured, like_count, view_count, published_at, created_at, author:profiles!author_id(full_name, username)")
      .eq("status", filter)
      .order("created_at", { ascending: false });
    if (search) q = q.ilike("title", `%${search}%`);
    const { data } = await q.limit(50);
    setArticles((data ?? []) as unknown as AdminArticle[]);
    setLoading(false);
  }, [filter, search]);

  useEffect(() => { load(); }, [load]);

  async function doAction(id: string, action: "feature" | "unfeature" | "remove") {
    setProcessing(id + action);
    await fetch(`/api/admin/articles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setProcessing(null);
    load();
  }

  return (
    <div className="space-y-6 lg:pt-0 pt-14">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-amber-400" /> Articles
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Feature or remove published articles</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 bg-[#111] border border-white/8 rounded-xl p-1">
          {(["published", "draft", "removed"] as ArticleFilter[]).map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors capitalize ${filter === f ? "bg-amber-400/20 text-amber-400" : "text-gray-500 hover:text-white"}`}
            >{f}</button>
          ))}
        </div>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title…"
            className="w-full bg-[#111] border border-white/8 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
          />
        </div>
        <button onClick={load} className="text-gray-500 hover:text-white p-2"><RefreshCcw className="w-4 h-4" /></button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-gray-600 text-sm">Loading…</div>
      ) : articles.length === 0 ? (
        <div className="py-16 text-center text-gray-600 text-sm">No articles found.</div>
      ) : (
        <div className="space-y-3">
          {articles.map((article) => (
            <div key={article.id} className="bg-[#111] border border-white/8 rounded-2xl p-4 flex gap-4">
              {article.cover_image_url && (
                <div className="relative w-20 h-14 shrink-0 rounded-xl overflow-hidden">
                  <Image src={article.cover_image_url} alt="" fill className="object-cover" sizes="80px" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-white font-semibold text-sm truncate">{article.title}</p>
                      {article.featured && (
                        <span className="text-xs bg-amber-400/20 text-amber-400 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                          <Star className="w-3 h-3 fill-amber-400" /> Featured
                        </span>
                      )}
                    </div>
                    <p className="text-gray-500 text-xs mt-0.5">
                      by {(article.author as { full_name: string | null } | null)?.full_name ?? "Unknown"} · {article.article_type} · {article.like_count} likes · {article.view_count} views
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 mt-3 flex-wrap">
                  <Link href={`/articles/${article.slug}`} target="_blank"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/6 text-gray-400 hover:text-white text-xs font-semibold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </Link>
                  {filter === "published" && (
                    <>
                      <button
                        disabled={processing === article.id + (article.featured ? "unfeature" : "feature")}
                        onClick={() => doAction(article.id, article.featured ? "unfeature" : "feature")}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                          article.featured
                            ? "bg-amber-400/20 text-amber-400 hover:bg-amber-400/10"
                            : "bg-white/6 text-gray-400 hover:text-amber-400 hover:bg-amber-400/10"
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" /> {article.featured ? "Unfeature" : "Feature"}
                      </button>
                      <button
                        disabled={processing === article.id + "remove"}
                        onClick={() => doAction(article.id, "remove")}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-semibold transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
