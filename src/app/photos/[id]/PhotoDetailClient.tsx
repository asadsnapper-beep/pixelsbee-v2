"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin, Eye, Heart, Share2, Bookmark, MessageCircle,
  ZoomIn, X, CheckCircle, Download, ShieldCheck,
  Camera, FileImage, HardDrive, Calendar, ExternalLink,
  AlertCircle, ChevronRight, Star,
} from "lucide-react";
import type { DbPhotoWithPhotographer, LicenseType, Purchase } from "@/types/database";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PrintOrderPanel from "@/components/print/PrintOrderPanel";

// ─── License definitions ─────────────────────────────────────────────────────
const LICENSE_META: Record<LicenseType, {
  label: string; color: string; desc: string;
  allows: string[]; restricts: string[];
}> = {
  personal: {
    label: "Personal Use",
    color: "blue",
    desc: "For personal, non-commercial use only.",
    allows: ["Personal prints", "Personal wallpaper", "Personal gifts"],
    restricts: ["Commercial use", "Social media ads", "Resale"],
  },
  editorial: {
    label: "Editorial",
    color: "green",
    desc: "News, blogs, and educational content.",
    allows: ["News articles", "Blog posts", "Educational media", "Non-profit use"],
    restricts: ["Commercial advertising", "Product promotion", "Resale"],
  },
  commercial: {
    label: "Commercial",
    color: "amber",
    desc: "Business, advertising, and commercial projects.",
    allows: ["Advertising", "Product packaging", "Business use", "Social media"],
    restricts: ["Resale as stock", "Exclusive ownership"],
  },
  exclusive: {
    label: "Exclusive Rights",
    color: "purple",
    desc: "Full exclusive rights — photo removed from marketplace.",
    allows: ["All commercial rights", "Resale", "Full ownership", "Sub-licensing"],
    restricts: [],
  },
};

const colorMap: Record<string, string> = {
  blue:   "border-blue-400/50 bg-blue-400/8 text-blue-400",
  green:  "border-green-400/50 bg-green-400/8 text-green-400",
  amber:  "border-amber-400/50 bg-amber-400/8 text-amber-400",
  purple: "border-purple-400/50 bg-purple-400/8 text-purple-400",
};

const ringMap: Record<string, string> = {
  blue: "ring-blue-400/40", green: "ring-green-400/40",
  amber: "ring-amber-400/40", purple: "ring-purple-400/40",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatFileSize(bytes: number | null) {
  if (!bytes) return "—";
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  return `${(bytes / 1_000).toFixed(0)} KB`;
}

function getMegapixels(w: number | null, h: number | null) {
  if (!w || !h) return null;
  return ((w * h) / 1_000_000).toFixed(0) + " MP";
}

const RAW_FORMATS = ["raw", "dng", "cr2", "cr3", "nef", "arw", "orf", "rw2", "tiff", "tif"];
const isRawAvailable = (format: string | null) =>
  format ? RAW_FORMATS.includes(format.toLowerCase()) : false;

// ─── Zoom Modal ───────────────────────────────────────────────────────────────
function ZoomModal({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/96 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
      >
        <X className="w-5 h-5" />
      </button>
      <div className="relative max-w-6xl max-h-[90vh] w-full h-full" onClick={(e) => e.stopPropagation()}>
        <Image src={src} alt={alt} fill className="object-contain" unoptimized />
      </div>
      <p className="absolute bottom-4 text-gray-500 text-xs">Watermarked preview — purchase to download original</p>
    </div>
  );
}

// ─── Photographer mini-card ───────────────────────────────────────────────────
function PhotographerCard({ photographer }: { photographer: DbPhotoWithPhotographer["photographer"] }) {
  const initials = (photographer.full_name ?? "?")
    .split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <Link
      href={`/photographers/${photographer.username}`}
      className="flex items-center gap-3 bg-white/4 hover:bg-white/7 border border-white/8 hover:border-white/15 rounded-xl p-3.5 transition-all group"
    >
      <div className="relative w-11 h-11 rounded-xl overflow-hidden flex-shrink-0">
        {photographer.avatar_url ? (
          <Image src={photographer.avatar_url} alt={photographer.full_name ?? ""} fill className="object-cover" unoptimized />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
            <span className="text-black font-black text-sm">{initials}</span>
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white font-semibold text-sm truncate">{photographer.full_name}</p>
        <div className="flex items-center gap-1.5">
          {photographer.status === "active" && (
            <CheckCircle className="w-3 h-3 text-amber-400 fill-amber-400/20 flex-shrink-0" />
          )}
          <p className="text-gray-500 text-xs truncate">
            {photographer.username ? `@${photographer.username}` : "Verified Photographer"}
          </p>
        </div>
        {photographer.rating > 0 && (
          <div className="flex items-center gap-0.5 mt-0.5">
            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
            <span className="text-amber-400 text-xs font-medium">{Number(photographer.rating).toFixed(1)}</span>
          </div>
        )}
      </div>
      <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-gray-300 transition-colors flex-shrink-0" />
    </Link>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
interface Props {
  photo: DbPhotoWithPhotographer;
  previewUrl: string;
  existingPurchase: Purchase | null;
  currentUserId: string | null;
}

export default function PhotoDetailClient({ photo, previewUrl, existingPurchase, currentUserId }: Props) {
  const router = useRouter();
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedLicense, setSelectedLicense] = useState<LicenseType | null>(null);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const mp = getMegapixels(photo.width, photo.height);
  const rawAvail = isRawAvailable(photo.format);

  // Build available licenses from photo record
  const availableLicenses: { type: LicenseType; price: number }[] = [
    photo.license_personal  && !photo.is_exclusive_sold ? { type: "personal",   price: photo.price_personal!  } : null,
    photo.license_editorial && !photo.is_exclusive_sold ? { type: "editorial",  price: photo.price_editorial! } : null,
    photo.license_commercial && !photo.is_exclusive_sold ? { type: "commercial", price: photo.price_commercial! } : null,
    photo.license_exclusive  && !photo.is_exclusive_sold ? { type: "exclusive",  price: photo.price_exclusive! } : null,
  ].filter(Boolean) as { type: LicenseType; price: number }[];

  const lowestPrice = availableLicenses.length > 0
    ? Math.min(...availableLicenses.map((l) => l.price))
    : null;

  const selectedPrice = selectedLicense
    ? availableLicenses.find((l) => l.type === selectedLicense)?.price ?? null
    : null;

  const handleBuy = () => {
    if (!currentUserId) { router.push("/login?next=" + encodeURIComponent(`/photos/${photo.id}`)); return; }
    if (!selectedLicense) return;
    router.push(`/checkout?photoId=${photo.id}&licenseType=${selectedLicense}`);
  };

  const handleShare = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const alreadyPurchasedThis = existingPurchase?.license_type === selectedLicense;

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Navbar />
      {zoomOpen && <ZoomModal src={previewUrl} alt={photo.title} onClose={() => setZoomOpen(false)} />}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-gray-500 text-xs mb-6">
          <Link href="/" className="hover:text-gray-300 transition-colors">Home</Link>
          <span>/</span>
          <Link href={`/photographers/${photo.photographer.username}`} className="hover:text-gray-300 transition-colors">
            {photo.photographer.full_name}
          </Link>
          <span>/</span>
          <span className="text-gray-300 truncate max-w-[200px]">{photo.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 items-start">

          {/* ── Left: Photo viewer ───────────────────────────── */}
          <div className="lg:col-span-3 space-y-4">
            {/* Main image */}
            <div
              className="relative rounded-2xl overflow-hidden bg-[#111] cursor-zoom-in group"
              style={{ aspectRatio: photo.width && photo.height ? `${photo.width}/${photo.height}` : "4/3" }}
              onClick={() => setZoomOpen(true)}
            >
              <Image
                src={previewUrl}
                alt={photo.title}
                fill
                className="object-contain"
                unoptimized
                priority
              />

              {/* Watermark badge */}
              <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm rounded-lg px-2.5 py-1.5">
                <div className="w-2 h-2 bg-amber-400 rounded-full" />
                <span className="text-amber-400 text-xs font-bold">PixelsBee</span>
                <span className="text-gray-400 text-xs">Watermarked Preview</span>
              </div>

              {/* Resolution badge */}
              <div className="absolute top-3 left-3 flex items-center gap-2">
                {mp && (
                  <span className="bg-black/60 backdrop-blur-sm text-white text-xs font-medium px-2.5 py-1 rounded-lg">
                    {mp}
                  </span>
                )}
                {rawAvail && (
                  <span className="bg-amber-400/20 border border-amber-400/40 text-amber-400 text-xs font-medium px-2.5 py-1 rounded-lg">
                    RAW Available
                  </span>
                )}
              </div>

              {/* Zoom hint */}
              <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="bg-black/60 backdrop-blur-sm rounded-lg p-1.5">
                  <ZoomIn className="w-4 h-4 text-white" />
                </div>
              </div>
            </div>

            {/* Action row */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setLiked(!liked)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm transition-all ${
                  liked ? "bg-red-500/15 text-red-400 border border-red-500/30" : "bg-white/5 border border-white/10 text-gray-400 hover:text-white"
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
                {photo.likes_count + (liked ? 1 : 0)}
              </button>
              <button
                onClick={() => setSaved(!saved)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm transition-all ${
                  saved ? "bg-amber-400/15 text-amber-400 border border-amber-400/30" : "bg-white/5 border border-white/10 text-gray-400 hover:text-white"
                }`}
              >
                <Bookmark className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
                {saved ? "Saved" : "Save"}
              </button>
              <button
                onClick={handleShare}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all"
              >
                <Share2 className="w-4 h-4" />
                {copied ? "Copied!" : "Share"}
              </button>
              <Link
                href={`/photographers/${photo.photographer.username}`}
                className="ml-auto flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all"
              >
                <MessageCircle className="w-4 h-4" /> Contact
              </Link>
            </div>

            {/* ── Photo metadata ───────────────────────────── */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-5">
              <h3 className="text-white font-bold text-sm uppercase tracking-widest mb-4">Photo Details</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  { icon: FileImage, label: "Resolution", value: photo.width && photo.height ? `${photo.width} × ${photo.height}px` : "—" },
                  { icon: Camera, label: "Format", value: photo.format?.toUpperCase() ?? "—" },
                  { icon: HardDrive, label: "File Size", value: formatFileSize(photo.file_size_bytes) },
                  { icon: Eye, label: "Views", value: (photo.views_count ?? 0).toLocaleString() },
                  { icon: Download, label: "Downloads", value: (photo.downloads_count ?? 0).toLocaleString() },
                  { icon: Calendar, label: "Uploaded", value: new Date(photo.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label}>
                    <div className="flex items-center gap-1.5 text-gray-500 text-xs mb-1">
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </div>
                    <p className="text-white text-sm font-medium">{value}</p>
                  </div>
                ))}
              </div>
              {photo.location && (
                <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-1.5 text-gray-400 text-sm">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" /> {photo.location}
                </div>
              )}
              {photo.species_tags && photo.species_tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {photo.species_tags.map((t) => (
                    <span key={t} className="text-xs bg-white/5 border border-white/10 text-gray-400 px-2.5 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
              )}
            </div>

            {/* ── License comparison table ─────────────────── */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-5">
              <h3 className="text-white font-bold text-sm uppercase tracking-widest mb-4 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400" /> License Guide
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-white/8">
                      <th className="text-left text-gray-500 font-medium pb-3 pr-4">Usage</th>
                      {(["personal","editorial","commercial","exclusive"] as LicenseType[]).map((l) => (
                        <th key={l} className="text-center text-gray-400 font-medium pb-3 px-2 capitalize">{l}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="space-y-1">
                    {[
                      ["Personal prints", true, true, true, true],
                      ["Editorial / news", false, true, true, true],
                      ["Social media (personal)", true, false, true, true],
                      ["Commercial advertising", false, false, true, true],
                      ["Product packaging", false, false, true, true],
                      ["Exclusive ownership", false, false, false, true],
                      ["Sub-licensing / resale", false, false, false, true],
                    ].map(([usage, ...vals]) => (
                      <tr key={String(usage)} className="border-b border-white/4">
                        <td className="text-gray-400 py-2.5 pr-4">{usage as string}</td>
                        {(vals as boolean[]).map((v, i) => (
                          <td key={i} className="text-center py-2.5 px-2">
                            {v
                              ? <span className="text-green-400">✓</span>
                              : <span className="text-gray-700">✗</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* ── Right: Buy panel (sticky) ────────────────────── */}
          <div className="lg:col-span-2 lg:sticky lg:top-24 space-y-4">

            {/* Title + meta */}
            <div>
              <h1 className="text-2xl font-black text-white leading-tight mb-2">{photo.title}</h1>
              {photo.description && (
                <p className="text-gray-400 text-sm leading-relaxed mb-3">{photo.description}</p>
              )}
              <div className="flex items-center flex-wrap gap-3 text-gray-500 text-xs">
                {photo.location && (
                  <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{photo.location}</span>
                )}
                <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{(photo.views_count ?? 0).toLocaleString()} views</span>
                {lowestPrice && !existingPurchase && (
                  <span className="text-amber-400 font-semibold">From ${lowestPrice}</span>
                )}
              </div>
            </div>

            {/* Photographer card */}
            <PhotographerCard photographer={photo.photographer} />

            {/* Already purchased */}
            {existingPurchase && (
              <div className="flex items-start gap-3 bg-green-500/10 border border-green-500/25 rounded-xl p-4">
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-green-400 font-semibold text-sm">You own this photo</p>
                  <p className="text-green-400/70 text-xs mt-0.5 capitalize">{existingPurchase.license_type} license · ${existingPurchase.amount_paid}</p>
                  <Link
                    href={`/api/download/${photo.id}`}
                    className="inline-flex items-center gap-1.5 mt-2 text-green-400 hover:text-green-300 text-xs underline transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> Download original
                  </Link>
                </div>
              </div>
            )}

            {/* Exclusive sold notice */}
            {photo.is_exclusive_sold && (
              <div className="flex items-start gap-3 bg-orange-500/10 border border-orange-500/25 rounded-xl p-4">
                <AlertCircle className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-orange-400 font-semibold text-sm">Exclusively sold</p>
                  <p className="text-orange-400/70 text-xs mt-0.5">This photo has been sold exclusively and is no longer available.</p>
                </div>
              </div>
            )}

            {/* License selector */}
            {!photo.is_exclusive_sold && !existingPurchase && availableLicenses.length > 0 && (
              <div className="bg-[#111] border border-white/8 rounded-2xl p-4 space-y-3">
                <p className="text-white font-bold text-sm uppercase tracking-widest">Select License</p>
                {availableLicenses.map(({ type, price }) => {
                  const meta = LICENSE_META[type];
                  const isSelected = selectedLicense === type;
                  return (
                    <button
                      key={type}
                      onClick={() => setSelectedLicense(type)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-all duration-200 ${
                        isSelected
                          ? `${colorMap[meta.color]} ring-1 ${ringMap[meta.color]}`
                          : "border-white/8 bg-white/3 hover:border-white/15 hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-white font-semibold text-sm">{meta.label}</span>
                        <span className={`font-black text-base ${isSelected ? "" : "text-white"}`}>${price}</span>
                      </div>
                      <p className="text-gray-500 text-xs">{meta.desc}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Buy + cart buttons */}
            {!photo.is_exclusive_sold && !existingPurchase && (
              <div className="space-y-2.5">
                <button
                  onClick={handleBuy}
                  disabled={!selectedLicense}
                  className="w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 disabled:bg-amber-400/30 disabled:cursor-not-allowed text-black font-black py-3.5 rounded-xl text-sm transition-colors"
                >
                  {selectedPrice ? `Buy License — $${selectedPrice}` : "Select a License to Buy"}
                </button>

                {selectedLicense && (
                  <p className="text-center text-gray-500 text-xs">
                    {LICENSE_META[selectedLicense].desc}
                  </p>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <div className="flex items-center gap-1.5 text-gray-500 text-xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-green-400" /> Secure payment
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-500 text-xs">
                    <Download className="w-3.5 h-3.5 text-blue-400" /> Instant download
                  </div>
                </div>
              </div>
            )}

            {/* Not logged in nudge */}
            {!currentUserId && (
              <p className="text-center text-gray-500 text-xs">
                <Link href="/login" className="text-amber-400 hover:underline">Sign in</Link> to purchase
              </p>
            )}

            {/* Print on demand */}
            {photo.print_enabled && (
              <PrintOrderPanel
                photoId={photo.id}
                previewUrl={previewUrl}
                printProducts={photo.print_products ?? {}}
                currentUserId={currentUserId}
              />
            )}

            {/* Stripe badge */}
            <div className="flex items-center justify-center gap-2 pt-1">
              <svg viewBox="0 0 60 25" className="h-5 text-gray-600 fill-current" aria-label="Stripe">
                <path d="M6 11.8c0-1.8 1.5-2.5 3.8-2.5 1.7 0 3.8.5 5.5 1.4V6.5C13.5 5.6 11.7 5 9.8 5 5 5 2 7.4 2 12c0 7.1 9.8 6 9.8 9 0 2.1-1.8 2.8-4.2 2.8-1.8 0-4.2-.8-6-1.9v4.4C3.4 27.2 5.6 28 7.6 28c5 0 8.3-2.5 8.3-7.1C15.9 13.5 6 14.8 6 11.8zm16.8-10l-5 1.1v3.6l5-1.1V1.8zm-5 5.4v20.6h5V7.2h-5zm11.4 0l-.2 2.4C30.2 8 32 7 34.5 7 39 7 42 10 42 15.1v12.7h-5V15.8c0-2.9-1.5-4.4-3.8-4.4-2.5 0-4 1.6-4 4.6v11.8h-5V7.2h4.8l.2.0zm22.8-.3c-5.5 0-9 3.8-9 10.1 0 6.8 3.8 10.8 9.8 10.8 2.8 0 5-.7 6.8-2.1l-1.8-3.4c-1.3.9-2.8 1.4-4.5 1.4-2.8 0-4.6-1.4-5.1-4.1H60c.1-.6.1-1.2.1-1.8C60.1 11 57.1 7 52 6.9zm-3.8 8.1c.3-2.8 1.9-4.4 3.8-4.4 2.2 0 3.5 1.5 3.5 4.4h-7.3z"/>
              </svg>
              <span className="text-gray-600 text-xs">Payments by Stripe</span>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
