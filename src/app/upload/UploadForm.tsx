"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Upload, X, Plus, CheckCircle2, AlertCircle, Loader2,
  Image as ImageIcon, Clock, Info, DollarSign, Tag,
  MapPin, FileText, Shield, Briefcase, BookOpen, User,
  ArrowRight, Eye,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import type { Profile } from "@/types/database";

// ─── License type definitions ────────────────────────────────────────────────
const LICENSE_TYPES = [
  {
    key: "personal" as const,
    label: "Personal Use",
    desc: "Print at home, wallpaper, personal gifts",
    range: "$25 – $75",
    suggested: 45,
    Icon: User,
    color: "blue",
    colorClasses: {
      active: "border-blue-400/50 bg-blue-400/8",
      badge: "bg-blue-400/10 text-blue-400 border-blue-400/20",
      dot: "bg-blue-400",
    },
  },
  {
    key: "editorial" as const,
    label: "Editorial",
    desc: "News articles, blogs, educational media",
    range: "$50 – $150",
    suggested: 95,
    Icon: BookOpen,
    color: "green",
    colorClasses: {
      active: "border-green-400/50 bg-green-400/8",
      badge: "bg-green-400/10 text-green-400 border-green-400/20",
      dot: "bg-green-400",
    },
  },
  {
    key: "commercial" as const,
    label: "Commercial",
    desc: "Ads, products, business marketing",
    range: "$100 – $500",
    suggested: 250,
    Icon: Briefcase,
    color: "amber",
    colorClasses: {
      active: "border-amber-400/50 bg-amber-400/8",
      badge: "bg-amber-400/10 text-amber-400 border-amber-400/20",
      dot: "bg-amber-400",
    },
  },
  {
    key: "exclusive" as const,
    label: "Exclusive Rights",
    desc: "Full exclusive ownership — photo removed from sale",
    range: "$500 – $2,000",
    suggested: 900,
    Icon: Shield,
    color: "purple",
    colorClasses: {
      active: "border-purple-400/50 bg-purple-400/8",
      badge: "bg-purple-400/10 text-purple-400 border-purple-400/20",
      dot: "bg-purple-400",
    },
  },
] as const;

type LicenseKey = "personal" | "editorial" | "commercial" | "exclusive";

interface LicenseState {
  enabled: boolean;
  price: string;
}

// ─── Watermark generator ─────────────────────────────────────────────────────
async function generateWatermarkedPreview(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      const MAX = 1400;
      const scale = Math.min(1, MAX / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;

      // Draw original
      ctx.drawImage(img, 0, 0, w, h);

      // Semi-transparent dark veil (subtle)
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      ctx.fillRect(0, 0, w, h);

      // Diagonal repeating watermark text
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = "#ffffff";
      const fontSize = Math.max(18, w * 0.038);
      ctx.font = `bold ${fontSize}px Inter, Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-Math.PI / 5);
      const spacingX = w * 0.38;
      const spacingY = h * 0.22;
      for (let x = -w * 1.2; x < w * 1.2; x += spacingX) {
        for (let y = -h * 1.2; y < h * 1.2; y += spacingY) {
          ctx.fillText("© PixelsBee", x, y);
        }
      }
      ctx.restore();

      // Bottom-left badge
      const badgeH = Math.max(28, h * 0.055);
      const badgeW = Math.max(140, w * 0.28);
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.beginPath();
      ctx.roundRect(12, h - badgeH - 12, badgeW, badgeH, 6);
      ctx.fill();

      // Amber dot
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(24, h - badgeH / 2 - 12, badgeH * 0.22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f59e0b";
      ctx.font = `bold ${badgeH * 0.42}px Inter, Arial, sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText("PixelsBee", 34, h - badgeH * 0.3 - 12);

      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.font = `${badgeH * 0.32}px Inter, Arial, sans-serif`;
      ctx.fillText("WATERMARKED PREVIEW", 34, h - 14);

      URL.revokeObjectURL(objectUrl);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Canvas blob failed"))),
        "image/jpeg",
        0.88
      );
    };

    img.onerror = () => reject(new Error("Image load failed"));
    img.src = objectUrl;
  });
}

// ─── Species tag input ───────────────────────────────────────────────────────
const SPECIES_SUGGESTIONS = [
  "Bengal Tiger", "Irrawaddy Dolphin", "Spotted Deer", "Gangetic Dolphin",
  "King Cobra", "Olive Ridley Turtle", "Indian Python", "Asian Elephant",
  "Kingfisher", "Oriental Darter", "Purple Heron", "Black-headed Ibis",
  "Saltwater Crocodile", "Water Monitor", "Fishing Cat", "Sundarbans",
];

// ─── Main UploadForm ─────────────────────────────────────────────────────────
export default function UploadForm({ profile }: { profile: Profile }) {
  const supabase = createClient();
  const dropRef = useRef<HTMLDivElement>(null);

  // File + preview state
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [watermarkedUrl, setWatermarkedUrl] = useState<string | null>(null);
  const [watermarkedBlob, setWatermarkedBlob] = useState<Blob | null>(null);
  const [processing, setProcessing] = useState(false);
  const [showWatermark, setShowWatermark] = useState(true);
  const [dragging, setDragging] = useState(false);

  // Form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [speciesTags, setSpeciesTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  // Licenses
  const [licenses, setLicenses] = useState<Record<LicenseKey, LicenseState>>({
    personal: { enabled: false, price: "" },
    editorial: { enabled: false, price: "" },
    commercial: { enabled: false, price: "" },
    exclusive: { enabled: false, price: "" },
  });

  // Print on demand
  const [printEnabled, setPrintEnabled] = useState(false);
  const [printMarkups, setPrintMarkups] = useState<Record<string, string>>({
    poster: "15", canvas: "25", mug: "10", tshirt: "12", phone_case: "10",
  });

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pending approval guard
  const isPending = profile.status === "pending";

  // ── File processing ──────────────────────────────────────────────────────
  const processFile = useCallback(async (f: File) => {
    if (!f.type.startsWith("image/")) {
      setError("Only image files are accepted (JPEG, PNG, WebP).");
      return;
    }
    if (f.size > 100 * 1024 * 1024) {
      setError("File too large — maximum 100 MB.");
      return;
    }

    setError(null);
    setFile(f);
    const url = URL.createObjectURL(f);
    setOriginalUrl(url);
    setWatermarkedUrl(null);
    setWatermarkedBlob(null);
    setProcessing(true);

    try {
      const blob = await generateWatermarkedPreview(f);
      const wUrl = URL.createObjectURL(blob);
      setWatermarkedBlob(blob);
      setWatermarkedUrl(wUrl);
    } catch {
      setError("Failed to generate watermarked preview.");
    } finally {
      setProcessing(false);
    }
  }, []);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      if (watermarkedUrl) URL.revokeObjectURL(watermarkedUrl);
    };
  }, [originalUrl, watermarkedUrl]);

  // ── Drag & Drop ──────────────────────────────────────────────────────────
  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) processFile(f);
  };
  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
  };

  // ── Tag helpers ──────────────────────────────────────────────────────────
  const addTag = (t: string) => {
    const trimmed = t.trim();
    if (trimmed && !speciesTags.includes(trimmed)) setSpeciesTags((s) => [...s, trimmed]);
    setTagInput("");
  };
  const removeTag = (t: string) => setSpeciesTags((s) => s.filter((x) => x !== t));

  // ── License helpers ──────────────────────────────────────────────────────
  const toggleLicense = (key: LicenseKey) =>
    setLicenses((l) => ({
      ...l,
      [key]: { ...l[key], enabled: !l[key].enabled },
    }));
  const setPrice = (key: LicenseKey, price: string) =>
    setLicenses((l) => ({ ...l, [key]: { ...l[key], price } }));
  const setSuggestedPrice = (key: LicenseKey, price: number) =>
    setLicenses((l) => ({ ...l, [key]: { ...l[key], price: String(price), enabled: true } }));

  const atLeastOneLicense = Object.values(licenses).some((l) => l.enabled);

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!file || !watermarkedBlob) { setError("Please select a photo."); return; }
    if (!title.trim()) { setError("Title is required."); return; }
    if (!atLeastOneLicense) { setError("Enable at least one license type."); return; }

    setError(null);
    setUploading(true);
    setProgress(10);

    try {
      const photoId = crypto.randomUUID();
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const originalPath = `${profile.id}/${photoId}.${ext}`;
      const previewPath = `${profile.id}/${photoId}_preview.jpg`;

      // Upload original (private)
      const { error: origErr } = await supabase.storage
        .from("photos-original")
        .upload(originalPath, file, { contentType: file.type, upsert: false });
      if (origErr) throw new Error(`Original upload failed: ${origErr.message}`);
      setProgress(45);

      // Upload watermarked preview (public)
      const { error: previewErr } = await supabase.storage
        .from("photos-preview")
        .upload(previewPath, watermarkedBlob, { contentType: "image/jpeg", upsert: false });
      if (previewErr) throw new Error(`Preview upload failed: ${previewErr.message}`);
      setProgress(75);

      // Get image dimensions from originalUrl
      let imgWidth: number | null = null;
      let imgHeight: number | null = null;
      if (originalUrl) {
        await new Promise<void>((res) => {
          const img = new window.Image();
          img.onload = () => { imgWidth = img.width; imgHeight = img.height; res(); };
          img.onerror = () => res();
          img.src = originalUrl;
        });
      }

      // Insert DB record
      const { error: dbErr } = await supabase.from("photos").insert({
        id: photoId,
        photographer_id: profile.id,
        title: title.trim(),
        description: description.trim() || null,
        location: location.trim() || null,
        species_tags: speciesTags.length > 0 ? speciesTags : null,
        preview_path: previewPath,
        original_path: originalPath,
        width: imgWidth,
        height: imgHeight,
        file_size_bytes: file.size,
        format: ext,
        status: "pending",
        license_personal: licenses.personal.enabled,
        price_personal: licenses.personal.enabled && licenses.personal.price
          ? parseFloat(licenses.personal.price) : null,
        license_editorial: licenses.editorial.enabled,
        price_editorial: licenses.editorial.enabled && licenses.editorial.price
          ? parseFloat(licenses.editorial.price) : null,
        license_commercial: licenses.commercial.enabled,
        price_commercial: licenses.commercial.enabled && licenses.commercial.price
          ? parseFloat(licenses.commercial.price) : null,
        license_exclusive: licenses.exclusive.enabled,
        price_exclusive: licenses.exclusive.enabled && licenses.exclusive.price
          ? parseFloat(licenses.exclusive.price) : null,
        print_enabled: printEnabled,
        print_products: printEnabled
          ? Object.fromEntries(
              Object.entries(printMarkups)
                .map(([k, v]) => [k, parseFloat(v) || 0])
            )
          : {},
      });

      if (dbErr) throw new Error(`Database error: ${dbErr.message}`);
      setProgress(100);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  // ── Pending state ────────────────────────────────────────────────────────
  if (isPending) {
    return (
      <div className="min-h-screen bg-[#0a0a0a]">
        <Navbar />
        <div className="max-w-lg mx-auto px-4 pt-32 text-center">
          <div className="w-16 h-16 bg-amber-400/10 rounded-full flex items-center justify-center mx-auto mb-5">
            <Clock className="w-8 h-8 text-amber-400" />
          </div>
          <h1 className="text-2xl font-black text-white mb-2">Account Pending Review</h1>
          <p className="text-gray-400 text-sm leading-relaxed mb-6">
            Your photographer account is pending admin approval. You'll be able to upload photos once approved — usually within 24 hours.
          </p>
          <Link href="/" className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-6 py-3 rounded-xl text-sm transition-colors">
            Browse Photos <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  // ── Success state ────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="min-h-screen bg-[#0a0a0a]">
        <Navbar />
        <div className="max-w-lg mx-auto px-4 pt-32 text-center">
          <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8 text-green-400" />
          </div>
          <h1 className="text-2xl font-black text-white mb-2">Photo Submitted!</h1>
          <p className="text-gray-400 text-sm leading-relaxed mb-6">
            Your photo is pending admin review. It will appear in your portfolio once approved — typically within a few hours.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => {
                setFile(null); setOriginalUrl(null); setWatermarkedUrl(null);
                setWatermarkedBlob(null); setTitle(""); setDescription("");
                setLocation(""); setSpeciesTags([]);
                setLicenses({ personal: { enabled: false, price: "" }, editorial: { enabled: false, price: "" }, commercial: { enabled: false, price: "" }, exclusive: { enabled: false, price: "" } });
                setPrintEnabled(false);
                setPrintMarkups({ poster: "15", canvas: "25", mug: "10", tshirt: "12", phone_case: "10" });
                setSuccess(false); setProgress(0);
              }}
              className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-5 py-2.5 rounded-xl text-sm transition-colors"
            >
              <Upload className="w-4 h-4" /> Upload Another
            </button>
            <Link href={`/photographers/${profile.username}`} className="flex items-center gap-2 border border-white/15 hover:border-white/25 text-white px-5 py-2.5 rounded-xl text-sm transition-colors">
              View Profile
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Main form ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {/* Page header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-gray-500 text-xs mb-3">
            <Link href="/" className="hover:text-gray-300 transition-colors">Home</Link>
            <span>/</span>
            <span className="text-gray-300">Upload Photo</span>
          </div>
          <h1 className="text-3xl font-black text-white">Upload a Photo</h1>
          <p className="text-gray-400 text-sm mt-1">
            Your photo will be reviewed before going live — usually within a few hours.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
          {/* ── Left: Drop zone + Preview (sticky) ───────────── */}
          <div className="lg:col-span-2 lg:sticky lg:top-24 space-y-4">
            {!file ? (
              /* Drop zone */
              <div
                ref={dropRef}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={`relative rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer
                  flex flex-col items-center justify-center text-center p-10 min-h-[320px]
                  ${dragging
                    ? "border-amber-400/70 bg-amber-400/5"
                    : "border-white/15 bg-white/3 hover:border-white/30 hover:bg-white/5"
                  }`}
                onClick={() => document.getElementById("file-input")?.click()}
              >
                <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4">
                  <Upload className={`w-8 h-8 ${dragging ? "text-amber-400" : "text-gray-500"}`} />
                </div>
                <p className="text-white font-semibold mb-1">
                  {dragging ? "Drop it here!" : "Drag & drop your photo"}
                </p>
                <p className="text-gray-500 text-sm mb-4">or click to browse</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {["JPEG", "PNG", "WebP", "TIFF"].map((f) => (
                    <span key={f} className="text-xs bg-white/5 border border-white/10 px-2.5 py-1 rounded-full text-gray-500">{f}</span>
                  ))}
                </div>
                <p className="text-gray-600 text-xs mt-3">Max 100 MB · Min 2000px recommended</p>
                <input id="file-input" type="file" accept="image/*" className="hidden" onChange={onFileInput} />
              </div>
            ) : (
              /* Preview */
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden bg-[#111] aspect-[4/3]">
                  {processing ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                      <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
                      <p className="text-gray-400 text-sm">Generating watermark…</p>
                    </div>
                  ) : (
                    <Image
                      src={(showWatermark ? watermarkedUrl : originalUrl) ?? ""}
                      alt="Preview"
                      fill
                      className="object-contain"
                      unoptimized
                    />
                  )}

                  {/* Top controls */}
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    {!processing && watermarkedUrl && (
                      <button
                        onClick={() => setShowWatermark(!showWatermark)}
                        className="flex items-center gap-1.5 bg-black/60 backdrop-blur-sm text-white text-xs px-2.5 py-1.5 rounded-lg hover:bg-black/80 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {showWatermark ? "Preview (watermarked)" : "Original"}
                      </button>
                    )}
                    <button
                      onClick={() => { setFile(null); setOriginalUrl(null); setWatermarkedUrl(null); setWatermarkedBlob(null); }}
                      className="bg-black/60 backdrop-blur-sm text-white p-1.5 rounded-lg hover:bg-red-500/80 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* File info */}
                <div className="bg-[#111] border border-white/8 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ImageIcon className="w-4 h-4 text-gray-500" />
                    <div>
                      <p className="text-white text-xs font-medium truncate max-w-[180px]">{file.name}</p>
                      <p className="text-gray-500 text-xs">{(file.size / (1024 * 1024)).toFixed(1)} MB</p>
                    </div>
                  </div>
                  {!processing && watermarkedBlob && (
                    <span className="flex items-center gap-1 text-green-400 text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                    </span>
                  )}
                </div>

                {/* Watermark notice */}
                <div className="flex items-start gap-2 bg-amber-400/5 border border-amber-400/15 rounded-xl px-3 py-2.5">
                  <Info className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                  <p className="text-amber-400/80 text-xs leading-relaxed">
                    Buyers see the watermarked preview. The original is securely stored and only delivered after purchase.
                  </p>
                </div>
              </div>
            )}

            {/* Upload progress */}
            {uploading && (
              <div className="bg-[#111] border border-white/8 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white text-sm font-medium">Uploading…</span>
                  <span className="text-amber-400 text-sm">{progress}%</span>
                </div>
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-gray-500 text-xs mt-2">
                  {progress < 45 ? "Uploading original…"
                    : progress < 75 ? "Uploading preview…"
                    : progress < 100 ? "Saving to database…"
                    : "Done!"}
                </p>
              </div>
            )}
          </div>

          {/* ── Right: Form ───────────────────────────────────── */}
          <div className="lg:col-span-3 space-y-6">

            {/* Error banner */}
            {error && (
              <div className="flex items-start gap-2.5 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            {/* ── Section: Basic info ─────────────────────────── */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-6 space-y-4">
              <h2 className="text-white font-bold text-sm uppercase tracking-widest flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" /> Photo Details
              </h2>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Title <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                  placeholder="e.g. Royal Bengal Tiger at Dawn"
                  className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors"
                />
                <p className="text-gray-600 text-xs mt-1 text-right">{title.length}/100</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Tell the story behind this shot — behaviour observed, time of day, conditions…"
                  className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Location</span>
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Sundarbans National Park, Bangladesh"
                  className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors"
                />
              </div>
            </div>

            {/* ── Section: Species tags ───────────────────────── */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-6 space-y-3">
              <h2 className="text-white font-bold text-sm uppercase tracking-widest flex items-center gap-2">
                <Tag className="w-4 h-4 text-amber-400" /> Species Tags
              </h2>

              {speciesTags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {speciesTags.map((t) => (
                    <span key={t} className="flex items-center gap-1 bg-amber-400/10 border border-amber-400/25 text-amber-300 text-xs px-2.5 py-1 rounded-full">
                      {t}
                      <button onClick={() => removeTag(t)} className="hover:text-white transition-colors">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(tagInput); } }}
                  placeholder="Type species and press Enter…"
                  className="flex-1 bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors"
                />
                <button onClick={() => addTag(tagInput)} className="bg-white/5 border border-white/10 hover:border-white/20 rounded-xl px-3 text-gray-400 hover:text-white transition-all">
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SPECIES_SUGGESTIONS.filter((s) => !speciesTags.includes(s)).slice(0, 9).map((s) => (
                  <button
                    key={s}
                    onClick={() => addTag(s)}
                    className="text-gray-500 hover:text-gray-200 border border-white/8 hover:border-white/20 bg-white/3 rounded-full px-2.5 py-0.5 text-xs transition-all"
                  >
                    + {s}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Section: License pricing ─────────────────────── */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-white font-bold text-sm uppercase tracking-widest flex items-center gap-2 mb-1">
                  <DollarSign className="w-4 h-4 text-amber-400" /> License Pricing
                </h2>
                <p className="text-gray-500 text-xs">Enable at least one license type. You keep 80% of each sale.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LICENSE_TYPES.map(({ key, label, desc, range, suggested, Icon, colorClasses }) => {
                  const lic = licenses[key];
                  return (
                    <div
                      key={key}
                      className={`rounded-xl border p-4 transition-all duration-200 ${
                        lic.enabled ? colorClasses.active : "border-white/8 bg-white/3"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${lic.enabled ? colorClasses.badge : "bg-white/5"}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-white font-semibold text-sm">{label}</p>
                            <p className="text-gray-500 text-xs">{desc}</p>
                          </div>
                        </div>
                        {/* Toggle */}
                        <button
                          onClick={() => toggleLicense(key)}
                          className={`flex-shrink-0 w-10 h-5 rounded-full transition-all duration-200 relative ${
                            lic.enabled ? "bg-amber-400" : "bg-white/15"
                          }`}
                        >
                          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${lic.enabled ? "left-5" : "left-0.5"}`} />
                        </button>
                      </div>

                      {lic.enabled && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="relative flex-1">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">$</span>
                              <input
                                type="number"
                                value={lic.price}
                                onChange={(e) => setPrice(key, e.target.value)}
                                min="1"
                                placeholder="0.00"
                                className="w-full bg-white/5 border border-white/15 focus:border-amber-400/50 rounded-lg pl-7 pr-3 py-2 text-white text-sm outline-none transition-colors"
                              />
                            </div>
                            <button
                              onClick={() => setSuggestedPrice(key, suggested)}
                              className="text-xs text-gray-500 hover:text-gray-200 whitespace-nowrap border border-white/10 hover:border-white/20 px-2.5 py-2 rounded-lg transition-all"
                            >
                              ${suggested}
                            </button>
                          </div>
                          <p className="text-gray-600 text-xs">Suggested: {range}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!atLeastOneLicense && (
                <p className="text-orange-400/80 text-xs flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" /> Enable at least one license to proceed.
                </p>
              )}
            </div>

            {/* ── Section: Print on Demand ────────────────────── */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-white font-bold text-sm uppercase tracking-widest flex items-center gap-2">
                    <span className="text-base">🖨️</span> Print on Demand
                  </h2>
                  <p className="text-gray-500 text-xs mt-0.5">Let buyers order physical prints, mugs, T-shirts and more.</p>
                </div>
                <button
                  onClick={() => setPrintEnabled(!printEnabled)}
                  className={`flex-shrink-0 w-11 h-6 rounded-full transition-all duration-200 relative ${printEnabled ? "bg-amber-400" : "bg-white/15"}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all duration-200 ${printEnabled ? "left-5.5" : "left-0.5"}`} />
                </button>
              </div>

              {printEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {([
                    { key: "poster",     icon: "🖼️", label: "Art Poster",   base: 9.95,  desc: "Premium matte paper" },
                    { key: "canvas",     icon: "🎨", label: "Canvas Print", base: 29.95, desc: "Gallery-wrapped canvas" },
                    { key: "mug",        icon: "☕", label: "Photo Mug",    base: 8.50,  desc: "White glossy, 11/15 oz" },
                    { key: "tshirt",     icon: "👕", label: "T-Shirt",      base: 13.25, desc: "Bella+Canvas unisex tee" },
                    { key: "phone_case", icon: "📱", label: "Phone Case",   base: 10.50, desc: "Tough dual-layer case" },
                  ] as const).map(({ key, icon, label, base, desc }) => {
                    const markup = parseFloat(printMarkups[key] || "0") || 0;
                    const selling = base + markup;
                    const earnings = Math.round(markup * 0.80 * 100) / 100;
                    return (
                      <div key={key} className="bg-[#0a0a0a] border border-white/8 rounded-xl p-3.5 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{icon}</span>
                          <div>
                            <p className="text-white font-semibold text-sm">{label}</p>
                            <p className="text-gray-600 text-xs">{desc}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span>Base: <span className="text-white">${base.toFixed(2)}</span></span>
                          <span>+</span>
                          <span>Your markup:</span>
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">$</span>
                          <input
                            type="number" min="0" step="1"
                            value={printMarkups[key]}
                            onChange={(e) => setPrintMarkups((p) => ({ ...p, [key]: e.target.value }))}
                            className="w-full bg-white/5 border border-white/10 focus:border-amber-400/50 rounded-lg pl-7 pr-3 py-2 text-white text-sm outline-none"
                          />
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Selling: <span className="text-white font-semibold">${selling.toFixed(2)}</span></span>
                          <span className="text-green-400">You earn: ${earnings.toFixed(2)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {printEnabled && (
                <p className="text-amber-400/70 text-xs flex items-start gap-1.5">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  Printful fulfills orders automatically. You earn 80% of your markup on each print sale.
                  Requires PRINTFUL_API_KEY in your environment.
                </p>
              )}
            </div>

            {/* ── Submit ──────────────────────────────────────── */}
            <button
              onClick={handleSubmit}
              disabled={uploading || processing || !file || !watermarkedBlob || !title.trim() || !atLeastOneLicense}
              className="w-full flex items-center justify-center gap-2.5 bg-amber-400 hover:bg-amber-300 disabled:bg-amber-400/30 disabled:cursor-not-allowed text-black font-black py-4 rounded-2xl text-base transition-colors"
            >
              {uploading ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Uploading…</>
              ) : (
                <><Upload className="w-5 h-5" /> Submit for Review</>
              )}
            </button>

            <p className="text-gray-600 text-xs text-center">
              By submitting you confirm this is your original work and you hold all rights.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
