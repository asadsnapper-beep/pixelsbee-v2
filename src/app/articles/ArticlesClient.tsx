"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Clock, Eye, Heart, Search, PenLine, BookOpen } from "lucide-react";
import type { ArticleWithAuthor, ArticleType } from "@/types/database";

const TYPE_LABELS: Record<ArticleType, string> = {
  guide: "Field Guide", story: "Story", technique: "Technique",
  gear: "Gear", conservation: "Conservation", news: "News",
};
const TYPE_COLORS: Record<ArticleType, string> = {
  guide: "bg-green-500/15 text-green-400",
  story: "bg-purple-500/15 text-purple-400",
  technique: "bg-blue-500/15 text-blue-400",
  gear: "bg-orange-500/15 text-orange-400",
  conservation: "bg-teal-500/15 text-teal-400",
  news: "bg-red-500/15 text-red-400",
};

const ALL_TYPES: Array<ArticleType | "all"> = ["all", "guide", "story", "technique", "gear", "conservation", "news"];

export default function ArticlesClient({ articles }: { articles: ArticleWithAuthor[] }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ArticleType | "all">("all");
  const [speciesFilter, setSpeciesFilter] = useState("");

  const filtered = articles.filter((a) => {
    const q = search.toLowerCase();
    const matchSearch = !q || a.title.toLowerCase().includes(q) || (a.excerpt ?? "").toLowerCase().includes(q);
    const matchType = typeFilter === "all" || a.article_type === typeFilter;
    const matchSpecies = !speciesFilter || a.species_tags.some((s) => s.toLowerCase().includes(speciesFilter.toLowerCase()));
    return matchSearch && matchType && matchSpecies;
  });

  const featured = filtered[0];
  const rest = filtered.slice(1);

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/3 w-96 h-96 bg-amber-500/4 rounded-full blur-3xl" />
      </div>
      <div className="max-w-6xl mx-auto relative">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black text-white mb-1">Wildlife Articles</h1>
            <p className="text-gray-500 text-sm">Guides, stories &amp; techniques by Bangladesh&apos;s top photographers</p>
          </div>
          <Link
            href="/articles/write"
            className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-5 py-2.5 rounded-xl text-sm transition-colors"
          >
            <PenLine className="w-4 h-4" /> Write Article
          </Link>
        </div>

        {/* Filters */}
        <div className="space-y-3 mb-8">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {ALL_TYPES.map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`shrink-0 text-xs font-semibold px-3.5 py-1.5 rounded-full transition-colors ${
                  typeFilter === t
                    ? "bg-amber-400 text-black"
                    : "bg-white/6 text-gray-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {t === "all" ? "All" : TYPE_LABELS[t]}
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search articles…"
                className="w-full bg-[#111] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
              />
            </div>
            <input
              value={speciesFilter} onChange={(e) => setSpeciesFilter(e.target.value)}
              placeholder="Species filter…"
              className="w-40 bg-[#111] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-24">
            <BookOpen className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-500">No articles found.</p>
          </div>
        ) : (
          <>
            {/* Featured */}
            {featured && (
              <Link href={`/articles/${featured.slug}`} className="group block mb-8">
                <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden hover:border-amber-400/20 transition-all">
                  <div className="grid grid-cols-1 md:grid-cols-2">
                    {featured.cover_image_url ? (
                      <div className="relative h-56 md:h-72 bg-[#0d0d0d]">
                        <Image src={featured.cover_image_url} alt={featured.title} fill className="object-cover" unoptimized />
                      </div>
                    ) : (
                      <div className="h-56 md:h-72 bg-gradient-to-br from-amber-400/10 to-orange-500/5 flex items-center justify-center">
                        <BookOpen className="w-16 h-16 text-amber-400/20" />
                      </div>
                    )}
                    <div className="p-6 flex flex-col justify-center space-y-3">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${TYPE_COLORS[featured.article_type]}`}>
                          {TYPE_LABELS[featured.article_type]}
                        </span>
                        <span className="text-xs text-gray-600 font-medium uppercase tracking-wider">Featured</span>
                      </div>
                      <h2 className="text-white font-black text-2xl leading-snug group-hover:text-amber-400 transition-colors">
                        {featured.title}
                      </h2>
                      {featured.excerpt && <p className="text-gray-400 text-sm leading-relaxed line-clamp-3">{featured.excerpt}</p>}
                      <div className="flex items-center gap-4 text-xs text-gray-600 pt-1">
                        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {featured.read_time_mins} min</span>
                        <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {featured.view_count}</span>
                        <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> {featured.like_count}</span>
                        <span>by {featured.author.full_name}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            )}

            {/* Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {rest.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ArticleCard({ article }: { article: ArticleWithAuthor }) {
  return (
    <Link href={`/articles/${article.slug}`} className="group bg-[#111] border border-white/8 rounded-2xl overflow-hidden hover:border-amber-400/20 transition-all flex flex-col">
      {article.cover_image_url ? (
        <div className="relative h-44 bg-[#0d0d0d]">
          <Image src={article.cover_image_url} alt={article.title} fill className="object-cover" unoptimized />
        </div>
      ) : (
        <div className="h-44 bg-gradient-to-br from-amber-400/8 to-transparent flex items-center justify-center">
          <BookOpen className="w-10 h-10 text-amber-400/15" />
        </div>
      )}
      <div className="p-4 flex flex-col flex-1 space-y-2">
        <span className={`self-start text-xs font-semibold px-2 py-0.5 rounded-full ${TYPE_COLORS[article.article_type]}`}>
          {TYPE_LABELS[article.article_type]}
        </span>
        <h3 className="text-white font-bold text-sm leading-snug group-hover:text-amber-400 transition-colors line-clamp-2">
          {article.title}
        </h3>
        {article.excerpt && <p className="text-gray-500 text-xs leading-relaxed line-clamp-2 flex-1">{article.excerpt}</p>}
        <div className="flex items-center justify-between text-xs text-gray-600 pt-1 border-t border-white/6">
          <span>{article.author.full_name}</span>
          <span className="flex items-center gap-2">
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {article.read_time_mins}m</span>
            <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> {article.like_count}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
