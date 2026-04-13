"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { ImageIcon, Search, CheckCircle2, XCircle, Star, RefreshCcw, Eye } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

type PhotoFilter = "pending" | "approved" | "rejected";

interface AdminPhoto {
  id: string;
  title: string;
  preview_path: string;
  status: string;
  featured: boolean;
  species_tags: string[] | null;
  created_at: string;
  photographer: { full_name: string | null; username: string | null } | null;
}

export default function AdminPhotosPage() {
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [filter, setFilter] = useState<PhotoFilter>("pending");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [processing, setProcessing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    let q = supabase
      .from("photos")
      .select("id, title, preview_path, status, featured, species_tags, created_at, photographer:profiles!photographer_id(full_name, username)")
      .eq("status", filter)
      .order("created_at", { ascending: false });
    if (search) q = q.ilike("title", `%${search}%`);
    const { data } = await q.limit(50);
    setPhotos((data ?? []) as unknown as AdminPhoto[]);
    setLoading(false);
  }, [filter, search]);

  useEffect(() => { load(); }, [load]);

  async function doAction(id: string, action: string, reason?: string) {
    setProcessing(id);
    await fetch(`/api/admin/photos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason }),
    });
    setProcessing(null);
    setRejectTarget(null);
    setReason("");
    load();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  function previewUrl(path: string) {
    return `${supabaseUrl}/storage/v1/object/public/photos/${path}`;
  }

  return (
    <div className="space-y-6 lg:pt-0 pt-14">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <ImageIcon className="w-6 h-6 text-amber-400" /> Photos Queue
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Review and approve submitted photos</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 bg-[#111] border border-white/8 rounded-xl p-1">
          {(["pending", "approved", "rejected"] as PhotoFilter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors capitalize ${
                filter === f ? "bg-amber-400/20 text-amber-400" : "text-gray-500 hover:text-white"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title…"
            className="w-full bg-[#111] border border-white/8 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
          />
        </div>
        <button onClick={load} className="text-gray-500 hover:text-white p-2"><RefreshCcw className="w-4 h-4" /></button>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="py-16 text-center text-gray-600 text-sm">Loading…</div>
      ) : photos.length === 0 ? (
        <div className="py-16 text-center text-gray-600 text-sm">No photos found.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {photos.map((photo) => (
            <div key={photo.id} className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
              {/* Image */}
              <div className="relative aspect-video bg-black">
                <Image
                  src={previewUrl(photo.preview_path)}
                  alt={photo.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
                {photo.featured && (
                  <div className="absolute top-2 right-2 bg-amber-400/90 text-black text-xs font-black px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Star className="w-3 h-3 fill-black" /> Featured
                  </div>
                )}
                <div className="absolute bottom-2 left-2">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    photo.status === "approved" ? "bg-green-500/80 text-white" :
                    photo.status === "rejected" ? "bg-red-500/80 text-white" :
                    "bg-amber-400/80 text-black"
                  }`}>{photo.status}</span>
                </div>
              </div>

              {/* Info */}
              <div className="p-4 space-y-3">
                <div>
                  <p className="text-white font-semibold text-sm truncate">{photo.title}</p>
                  <p className="text-gray-500 text-xs">by {photo.photographer?.full_name ?? "Unknown"}</p>
                </div>
                {photo.species_tags && (
                  <div className="flex flex-wrap gap-1">
                    {photo.species_tags.slice(0, 3).map((t) => (
                      <span key={t} className="text-xs bg-white/6 text-gray-400 px-2 py-0.5 rounded-full">{t}</span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Link
                    href={`/photos/${photo.id}`}
                    target="_blank"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/6 text-gray-400 hover:text-white text-xs font-semibold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </Link>
                  {photo.status === "pending" && (
                    <>
                      <button
                        disabled={processing === photo.id}
                        onClick={() => doAction(photo.id, "approve")}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-500/15 text-green-400 hover:bg-green-500/25 text-xs font-semibold transition-colors disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => setRejectTarget(photo.id)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 text-xs font-semibold transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {photo.status === "approved" && (
                    <button
                      disabled={processing === photo.id}
                      onClick={() => doAction(photo.id, photo.featured ? "unfeature" : "feature")}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                        photo.featured
                          ? "bg-amber-400/20 text-amber-400 hover:bg-amber-400/10"
                          : "bg-white/6 text-gray-400 hover:text-amber-400 hover:bg-amber-400/10"
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" /> {photo.featured ? "Unfeature" : "Feature"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setRejectTarget(null)}>
          <div className="bg-[#111] border border-white/10 rounded-2xl p-6 w-full max-w-sm mx-4 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-white font-bold">Reject photo</h3>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Rejection reason (optional)"
              rows={3}
              className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-400/40 resize-none"
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setRejectTarget(null)} className="px-4 py-2 rounded-xl bg-white/8 text-gray-400 hover:text-white text-sm font-semibold transition-colors">
                Cancel
              </button>
              <button
                disabled={processing === rejectTarget}
                onClick={() => doAction(rejectTarget, "reject", reason || undefined)}
                className="px-4 py-2 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {processing === rejectTarget ? "Rejecting…" : "Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
