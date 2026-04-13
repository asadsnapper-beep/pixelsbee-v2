"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft, Save, Send, Eye, X, Plus, Tag, AlertCircle, Loader2, ChevronDown,
} from "lucide-react";
import type { ArticleType } from "@/types/database";
import PhotoPickerModal from "@/components/editor/PhotoPickerModal";

const ArticleEditor = dynamic(() => import("@/components/editor/ArticleEditor"), { ssr: false });

const ARTICLE_TYPES: { value: ArticleType; label: string }[] = [
  { value: "guide", label: "Field Guide" },
  { value: "story", label: "Story" },
  { value: "technique", label: "Technique" },
  { value: "gear", label: "Gear Review" },
  { value: "conservation", label: "Conservation" },
  { value: "news", label: "News" },
];

const SPECIES_SUGGESTIONS = [
  "Bengal Tiger", "Irrawaddy Dolphin", "Gangetic Dolphin", "King Cobra",
  "Gharial", "Fishing Cat", "Clouded Leopard", "Spot-billed Pelican",
  "Greater Adjutant", "Sarus Crane", "Saltwater Crocodile",
];

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
}

interface WriteArticleClientProps {
  userId: string;
  authorName: string;
  initialData?: {
    id: string;
    title: string;
    slug: string;
    cover_image_url: string | null;
    content: Record<string, unknown>;
    excerpt: string | null;
    article_type: ArticleType;
    species_tags: string[];
    seo_title: string | null;
    seo_description: string | null;
    status: "draft" | "published";
  };
}

export default function WriteArticleClient({ userId, authorName, initialData }: WriteArticleClientProps) {
  const router = useRouter();
  const isEdit = !!initialData;

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [slugManual, setSlugManual] = useState(isEdit);
  const [coverImageUrl, setCoverImageUrl] = useState(initialData?.cover_image_url ?? "");
  const [content, setContent] = useState<Record<string, unknown>>(initialData?.content ?? {});
  const [wordCount, setWordCount] = useState(0);
  const [excerpt, setExcerpt] = useState(initialData?.excerpt ?? "");
  const [articleType, setArticleType] = useState<ArticleType>(initialData?.article_type ?? "guide");
  const [speciesTags, setSpeciesTags] = useState<string[]>(initialData?.species_tags ?? []);
  const [speciesInput, setSpeciesInput] = useState("");
  const [seoTitle, setSeoTitle] = useState(initialData?.seo_title ?? "");
  const [seoDescription, setSeoDescription] = useState(initialData?.seo_description ?? "");
  const [seoOpen, setSeoOpen] = useState(false);

  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false);
  const [photoInsertCallback, setPhotoInsertCallback] = useState<((url: string, id: string) => void) | null>(null);

  const readTime = Math.max(1, Math.round(wordCount / 200));

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugManual) setSlug(slugify(val));
  };

  const handleEditorChange = useCallback((c: Record<string, unknown>, wc: number) => {
    setContent(c);
    setWordCount(wc);
  }, []);

  const addSpecies = (tag: string) => {
    const t = tag.trim();
    if (t && !speciesTags.includes(t)) setSpeciesTags((p) => [...p, t]);
    setSpeciesInput("");
  };

  const openPhotoPicker = () => {
    setPhotoPickerOpen(true);
  };

  // Called when user picks a photo — we need to forward the URL into the editor
  // We use a global event approach since the editor is dynamic-loaded
  const handlePhotoInsert = (photo: { id: string; title: string }, previewUrl: string) => {
    setPhotoPickerOpen(false);
    // Dispatch a custom event that ArticleEditor listens for
    window.dispatchEvent(new CustomEvent("pixelsbee:insert-photo", {
      detail: { url: previewUrl, photoId: photo.id, title: photo.title },
    }));
  };

  const save = async (status: "draft" | "published") => {
    if (!title.trim()) { setError("Title is required."); return; }
    if (!slug.trim()) { setError("Slug is required."); return; }

    setSaving(status === "published" ? "publish" : "draft");
    setError(null);

    const supabase = createClient();

    const payload = {
      author_id: userId,
      title: title.trim(),
      slug: slug.trim(),
      cover_image_url: coverImageUrl || null,
      content,
      excerpt: excerpt || null,
      article_type: articleType,
      species_tags: speciesTags,
      read_time_mins: readTime,
      seo_title: seoTitle || null,
      seo_description: seoDescription || null,
      status,
      published_at: status === "published" ? new Date().toISOString() : null,
    };

    let err;
    if (isEdit && initialData) {
      const { error: e } = await supabase.from("articles").update(payload).eq("id", initialData.id);
      err = e;
    } else {
      const { error: e } = await supabase.from("articles").insert(payload);
      err = e;
    }

    if (err) {
      setError(err.message.includes("unique") ? "That slug is already taken. Try a different title." : err.message);
      setSaving(null);
      return;
    }

    router.push(status === "published" ? `/articles/${slug}` : "/articles/write");
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-10 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6 gap-4">
          <Link href="/articles" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-200 text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" /> Articles
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-gray-600 text-xs">{readTime} min read · {wordCount} words</span>
            <button
              onClick={() => save("draft")}
              disabled={!!saving}
              className="flex items-center gap-1.5 bg-white/8 hover:bg-white/12 text-gray-300 font-semibold text-sm px-4 py-2 rounded-xl transition-colors disabled:opacity-50"
            >
              {saving === "draft" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Draft
            </button>
            <button
              onClick={() => save("published")}
              disabled={!!saving}
              className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-bold text-sm px-4 py-2 rounded-xl transition-colors"
            >
              {saving === "publish" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Publish
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
          {/* ── Editor column ── */}
          <div className="space-y-4">
            {/* Title */}
            <input
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Article title…"
              className="w-full bg-transparent text-white font-black text-3xl placeholder-gray-700 border-none outline-none leading-tight"
            />

            {/* Slug */}
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <Eye className="w-3.5 h-3.5" />
              <span>pixelsbee.com/articles/</span>
              <input
                value={slug}
                onChange={(e) => { setSlug(e.target.value); setSlugManual(true); }}
                className="flex-1 bg-transparent text-gray-400 border-b border-white/10 focus:border-amber-400/40 outline-none pb-0.5"
              />
            </div>

            {/* Cover image URL */}
            <input
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="Cover image URL (optional)…"
              className="w-full bg-[#111] border border-white/8 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
            />

            {/* Editor */}
            <ArticleEditor
              content={content}
              onChange={handleEditorChange}
              onInsertPhoto={openPhotoPicker}
            />

            {error && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            {/* SEO toggle */}
            <button
              type="button"
              onClick={() => setSeoOpen(!seoOpen)}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-300 text-sm transition-colors"
            >
              <ChevronDown className={`w-4 h-4 transition-transform ${seoOpen ? "rotate-180" : ""}`} />
              SEO settings
            </button>

            {seoOpen && (
              <div className="space-y-3 bg-[#111] border border-white/8 rounded-xl p-4">
                <div>
                  <label className="text-gray-500 text-xs mb-1 block">SEO Title <span className="text-gray-600">(defaults to article title)</span></label>
                  <input
                    value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)}
                    maxLength={60}
                    className="w-full bg-[#0a0a0a] border border-white/8 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-400/40"
                  />
                  <p className="text-gray-700 text-xs mt-0.5">{seoTitle.length}/60</p>
                </div>
                <div>
                  <label className="text-gray-500 text-xs mb-1 block">SEO Description</label>
                  <textarea
                    value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)}
                    rows={2} maxLength={160}
                    className="w-full bg-[#0a0a0a] border border-white/8 rounded-lg px-3 py-2 text-white text-sm resize-none focus:outline-none focus:border-amber-400/40"
                  />
                  <p className="text-gray-700 text-xs mt-0.5">{seoDescription.length}/160</p>
                </div>
              </div>
            )}
          </div>

          {/* ── Sidebar ── */}
          <div className="space-y-4">
            {/* Article type */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-4 space-y-3">
              <p className="text-white font-semibold text-sm">Article Type</p>
              <div className="flex flex-wrap gap-2">
                {ARTICLE_TYPES.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setArticleType(value)}
                    className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
                      articleType === value
                        ? "bg-amber-400 text-black"
                        : "bg-white/6 text-gray-400 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Species tags */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-4 space-y-3">
              <p className="text-white font-semibold text-sm">Species Tags</p>
              <div className="flex gap-2">
                <input
                  value={speciesInput}
                  onChange={(e) => setSpeciesInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addSpecies(speciesInput); } }}
                  placeholder="Add tag…"
                  className="flex-1 bg-[#0a0a0a] border border-white/8 rounded-lg px-3 py-2 text-white text-xs placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
                />
                <button type="button" onClick={() => addSpecies(speciesInput)} className="bg-amber-400/15 hover:bg-amber-400/25 text-amber-400 px-2 rounded-lg transition-colors">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SPECIES_SUGGESTIONS.filter((s) => !speciesTags.includes(s)).slice(0, 6).map((s) => (
                  <button key={s} type="button" onClick={() => addSpecies(s)}
                    className="text-xs text-gray-600 hover:text-amber-400 border border-white/6 hover:border-amber-400/20 px-2 py-0.5 rounded-full transition-colors">
                    +{s}
                  </button>
                ))}
              </div>
              {speciesTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {speciesTags.map((t) => (
                    <span key={t} className="flex items-center gap-1 bg-amber-400/15 text-amber-400 text-xs px-2 py-0.5 rounded-full">
                      <Tag className="w-2.5 h-2.5" /> {t}
                      <button type="button" onClick={() => setSpeciesTags((p) => p.filter((s) => s !== t))}>
                        <X className="w-2.5 h-2.5 ml-0.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Excerpt */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-4 space-y-2">
              <p className="text-white font-semibold text-sm">Excerpt</p>
              <textarea
                rows={3} value={excerpt} onChange={(e) => setExcerpt(e.target.value)}
                maxLength={300}
                placeholder="Short summary shown in article cards…"
                className="w-full bg-[#0a0a0a] border border-white/8 rounded-lg px-3 py-2 text-white text-xs placeholder-gray-600 resize-none focus:outline-none focus:border-amber-400/40"
              />
              <p className="text-gray-700 text-xs">{excerpt.length}/300</p>
            </div>

            {/* Stats preview */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-4 space-y-2 text-xs text-gray-500">
              <p className="text-white font-semibold text-sm mb-1">Preview</p>
              <p>{wordCount} words · {readTime} min read</p>
              <p>By {authorName}</p>
            </div>
          </div>
        </div>
      </div>

      {photoPickerOpen && (
        <PhotoPickerModal
          onInsert={handlePhotoInsert}
          onClose={() => setPhotoPickerOpen(false)}
        />
      )}
    </div>
  );
}
