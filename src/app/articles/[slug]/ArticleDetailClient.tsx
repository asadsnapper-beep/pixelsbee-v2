"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { generateHTML } from "@tiptap/html";
import StarterKit from "@tiptap/starter-kit";
import ImageExt from "@tiptap/extension-image";
import LinkExt from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import {
  Heart, Eye, Clock, Share2, BookOpen, MessageSquare,
  Send, ArrowLeft, Pencil, Check, Link2, X, ShoppingCart,
} from "lucide-react";
import type { ArticleWithAuthor, ArticleComment, ArticleType } from "@/types/database";
import { createClient } from "@/lib/supabase/client";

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

interface RelatedArticle {
  id: string;
  title: string;
  slug: string;
  cover_image_url: string | null;
  article_type: string;
  read_time_mins: number;
  author: { full_name: string | null } | { full_name: string | null }[];
}

interface BuyModalState {
  photoId: string;
  previewUrl: string;
}

export default function ArticleDetailClient({
  article, comments: initialComments, related, currentUserId, userLiked: initialLiked,
}: {
  article: ArticleWithAuthor;
  comments: ArticleComment[];
  related: RelatedArticle[];
  currentUserId: string | null;
  userLiked: boolean;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(article.like_count);
  const [liking, setLiking] = useState(false);

  const [comments, setComments] = useState(initialComments);
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  const [copied, setCopied] = useState(false);
  const [buyModal, setBuyModal] = useState<BuyModalState | null>(null);

  // Render Tiptap JSON → HTML
  const html = generateHTML(article.content as Parameters<typeof generateHTML>[0], [
    StarterKit,
    Underline,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    ImageExt.configure({ inline: false }),
    LinkExt.configure({ HTMLAttributes: { class: "text-amber-400 underline" } }),
  ]);

  // Intercept image clicks for buy modal
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const img = target.closest("img[data-photo-id]") as HTMLImageElement | null;
      if (img) {
        e.preventDefault();
        setBuyModal({ photoId: img.dataset.photoId!, previewUrl: img.src });
      }
    };
    document.getElementById("article-body")?.addEventListener("click", handler);
    return () => document.getElementById("article-body")?.removeEventListener("click", handler);
  }, []);

  const handleLike = async () => {
    if (!currentUserId) { router.push("/login"); return; }
    setLiking(true);
    const supabase = createClient();
    if (liked) {
      await supabase.from("article_likes").delete().eq("user_id", currentUserId).eq("article_id", article.id);
      setLiked(false);
      setLikeCount((n) => n - 1);
    } else {
      await supabase.from("article_likes").insert({ user_id: currentUserId, article_id: article.id });
      setLiked(true);
      setLikeCount((n) => n + 1);
    }
    setLiking(false);
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId || !commentText.trim()) return;
    setPostingComment(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("article_comments")
      .insert({ article_id: article.id, author_id: currentUserId, content: commentText.trim() })
      .select("*, author:profiles!author_id(id, full_name, avatar_url, username)")
      .single();
    if (data) setComments((prev) => [...prev, data as ArticleComment]);
    setCommentText("");
    setPostingComment(false);
  };

  const handleDeleteComment = async (commentId: string) => {
    const supabase = createClient();
    await supabase.from("article_comments").delete().eq("id", commentId);
    setComments((prev) => prev.filter((c) => c.id !== commentId));
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) { navigator.share({ title: article.title, url }); return; }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const publishedDate = article.published_at
    ? new Date(article.published_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
    : "";

  return (
    <div className="min-h-screen bg-[#0a0a0a] pb-20">
      {/* Cover */}
      {article.cover_image_url && (
        <div className="relative h-72 md:h-96 w-full bg-[#0d0d0d]">
          <Image src={article.cover_image_url} alt={article.title} fill className="object-cover" priority unoptimized />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/40 to-transparent" />
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4">
        {/* Back + Edit */}
        <div className={`flex items-center justify-between ${article.cover_image_url ? "-mt-8 relative" : "pt-10"} mb-6`}>
          <Link href="/articles" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-200 text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" /> Articles
          </Link>
          {currentUserId === article.author_id && (
            <Link href={`/articles/${article.slug}/edit`} className="inline-flex items-center gap-1.5 text-gray-500 hover:text-amber-400 text-sm transition-colors">
              <Pencil className="w-4 h-4" /> Edit
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-10">
          {/* ── Article body ── */}
          <div>
            {/* Meta */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${TYPE_COLORS[article.article_type]}`}>
                {TYPE_LABELS[article.article_type]}
              </span>
              {article.species_tags.map((t) => (
                <span key={t} className="text-xs bg-amber-400/10 text-amber-400/80 px-2.5 py-1 rounded-full">{t}</span>
              ))}
            </div>

            <h1 className="text-3xl md:text-4xl font-black text-white leading-tight mb-4">{article.title}</h1>

            {article.excerpt && (
              <p className="text-gray-400 text-lg leading-relaxed mb-6 border-l-2 border-amber-400/40 pl-4 italic">
                {article.excerpt}
              </p>
            )}

            <div className="flex items-center gap-4 text-xs text-gray-500 mb-8 pb-6 border-b border-white/8">
              <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {article.read_time_mins} min read</span>
              <span className="flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" /> {article.view_count} views</span>
              <span className="flex items-center gap-1.5"><Heart className="w-3.5 h-3.5" /> {likeCount}</span>
              {publishedDate && <span>{publishedDate}</span>}
            </div>

            {/* Article content */}
            <div
              id="article-body"
              className="article-body"
              dangerouslySetInnerHTML={{ __html: html }}
            />

            {/* Photo buy hint */}
            <div className="mt-6 mb-8 bg-amber-400/5 border border-amber-400/15 rounded-xl px-4 py-3 text-xs text-amber-400/70 flex items-center gap-2">
              <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
              Tap any photo in this article to purchase a license.
            </div>

            {/* Like + Share */}
            <div className="flex items-center gap-3 py-6 border-t border-white/8">
              <button
                onClick={handleLike}
                disabled={liking}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
                  liked
                    ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                    : "bg-white/8 text-gray-400 hover:bg-white/12 hover:text-white"
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
                {likeCount} {likeCount === 1 ? "like" : "likes"}
              </button>

              <button
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/8 text-gray-400 hover:bg-white/12 hover:text-white font-semibold text-sm transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-green-400" /> : <Share2 className="w-4 h-4" />}
                {copied ? "Copied!" : "Share"}
              </button>

              <button
                onClick={() => navigator.clipboard.writeText(window.location.href).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/8 text-gray-400 hover:bg-white/12 hover:text-white font-semibold text-sm transition-colors"
              >
                <Link2 className="w-4 h-4" /> Copy link
              </button>
            </div>

            {/* Comments */}
            <div className="pt-6 border-t border-white/8 space-y-6">
              <h3 className="text-white font-bold text-lg flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-amber-400" />
                {comments.length} Comment{comments.length !== 1 ? "s" : ""}
              </h3>

              {currentUserId ? (
                <form onSubmit={handleComment} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-400/20 flex items-center justify-center text-amber-400 font-bold text-sm shrink-0 mt-1">
                    U
                  </div>
                  <div className="flex-1 space-y-2">
                    <textarea
                      value={commentText} onChange={(e) => setCommentText(e.target.value)}
                      rows={2} placeholder="Write a comment…"
                      className="w-full bg-[#111] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 resize-none focus:outline-none focus:border-amber-400/40"
                    />
                    <button
                      type="submit" disabled={postingComment || !commentText.trim()}
                      className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-black font-bold text-xs px-4 py-2 rounded-lg transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" /> Post
                    </button>
                  </div>
                </form>
              ) : (
                <Link href="/login" className="text-amber-400 text-sm hover:text-amber-300 transition-colors">
                  Login to comment →
                </Link>
              )}

              <div className="space-y-4">
                {comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-amber-400/15 flex items-center justify-center text-amber-400 font-bold text-sm shrink-0">
                      {comment.author.full_name?.charAt(0) ?? "?"}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-white font-semibold text-sm">{comment.author.full_name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-600 text-xs">{new Date(comment.created_at).toLocaleDateString()}</span>
                          {currentUserId === comment.author_id && (
                            <button onClick={() => handleDeleteComment(comment.id)} className="text-gray-600 hover:text-red-400 transition-colors">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-gray-300 text-sm leading-relaxed">{comment.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Sidebar ── */}
          <div className="space-y-5 lg:sticky lg:top-8 self-start">
            {/* Author card */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-5 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-amber-400/20 flex items-center justify-center text-amber-400 font-black text-2xl mx-auto">
                {article.author.avatar_url ? (
                  <Image src={article.author.avatar_url} alt={article.author.full_name ?? ""} width={64} height={64} className="rounded-full object-cover" unoptimized />
                ) : (
                  article.author.full_name?.charAt(0) ?? "?"
                )}
              </div>
              <div>
                <p className="text-white font-bold">{article.author.full_name}</p>
                {article.author.location && <p className="text-gray-500 text-xs">{article.author.location}</p>}
              </div>
              {article.author.bio && <p className="text-gray-400 text-xs leading-relaxed line-clamp-3">{article.author.bio}</p>}
              {article.author.username && (
                <Link
                  href={`/photographers/${article.author.username}`}
                  className="block w-full text-center bg-amber-400/15 hover:bg-amber-400/25 text-amber-400 font-semibold text-sm py-2 rounded-xl transition-colors"
                >
                  View Profile
                </Link>
              )}
            </div>

            {/* Share */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-5 space-y-3">
              <p className="text-white font-semibold text-sm">Share Article</p>
              <div className="flex flex-col gap-2">
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 text-gray-400 hover:text-white text-sm transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                  Share on X
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 text-gray-400 hover:text-white text-sm transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                  Share on Facebook
                </a>
                <button
                  onClick={handleShare}
                  className="flex items-center gap-2 text-gray-400 hover:text-white text-sm transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-green-400" /> : <Link2 className="w-4 h-4" />}
                  {copied ? "Copied!" : "Copy link"}
                </button>
              </div>
            </div>

            {/* Related */}
            {related.length > 0 && (
              <div className="bg-[#111] border border-white/8 rounded-2xl p-5 space-y-3">
                <p className="text-white font-semibold text-sm">Related Articles</p>
                {related.map((rel) => (
                  <Link key={rel.id} href={`/articles/${rel.slug}`} className="group flex gap-3 items-start">
                    {rel.cover_image_url ? (
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-[#0d0d0d]">
                        <Image src={rel.cover_image_url} alt={rel.title} fill className="object-cover" unoptimized />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-amber-400/10 flex items-center justify-center shrink-0">
                        <BookOpen className="w-5 h-5 text-amber-400/30" />
                      </div>
                    )}
                    <div>
                      <p className="text-gray-300 text-xs font-semibold leading-snug group-hover:text-amber-400 transition-colors line-clamp-2">{rel.title}</p>
                      <p className="text-gray-600 text-xs mt-0.5">{rel.read_time_mins} min · {Array.isArray(rel.author) ? rel.author[0]?.full_name : rel.author.full_name}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inline photo buy modal */}
      {buyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="relative h-48 bg-[#0d0d0d]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={buyModal.previewUrl} alt="Photo preview" className="w-full h-full object-contain" />
              <button onClick={() => setBuyModal(null)} className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 flex items-center justify-center text-white hover:bg-black/80 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-white font-bold">License this photo</p>
              <p className="text-gray-400 text-xs">Purchase a license to use this photo in your projects.</p>
              <div className="flex gap-2">
                <Link
                  href={`/photos/${buyModal.photoId}`}
                  className="flex-1 text-center bg-amber-400 hover:bg-amber-300 text-black font-bold py-2.5 rounded-xl text-sm transition-colors"
                >
                  View &amp; Buy
                </Link>
                <button
                  onClick={() => setBuyModal(null)}
                  className="px-4 py-2.5 bg-white/8 hover:bg-white/12 text-gray-400 rounded-xl text-sm transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
