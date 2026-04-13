"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  MapPin, Star, Heart, ShoppingCart, Eye, Award,
  Camera, BookOpen, FolderOpen, User, ExternalLink,
  CheckCircle, Share2, Bell, ChevronDown, SlidersHorizontal,
  ArrowUpDown, X, Globe, Image as ImageIcon,
} from "lucide-react";
import type { Profile, Photo } from "@/types/database";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// ─── Mock photos (replace with Supabase query when photos table is built) ───
const MOCK_PHOTOS: Photo[] = [
  { id: 1, src: "https://images.unsplash.com/photo-1549366021-9f761d040a94?w=600&q=85", title: "Royal Bengal Tiger", price: 120, likes: 847, views: "12.4k", species: "Bengal Tiger", license: "Commercial", aspectClass: "aspect-[3/4]", featured: true },
  { id: 2, src: "https://images.unsplash.com/photo-1444464666168-49d633b86797?w=600&q=85", title: "Kingfisher at Dawn", price: 75, likes: 523, views: "8.1k", species: "Kingfisher", license: "Editorial", aspectClass: "aspect-[4/3]" },
  { id: 3, src: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=85", title: "Irrawaddy Dolphin", price: 95, likes: 634, views: "9.8k", species: "Irrawaddy Dolphin", license: "Commercial", aspectClass: "aspect-[1/1]" },
  { id: 4, src: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600&q=85", title: "Mangrove at Twilight", price: 110, likes: 712, views: "11.2k", species: "Landscape", license: "Personal", aspectClass: "aspect-[2/3]", featured: true },
  { id: 5, src: "https://images.unsplash.com/photo-1462275646964-a0e3386b89fa?w=600&q=85", title: "Spotted Deer Herd", price: 65, likes: 389, views: "6.2k", species: "Spotted Deer", license: "Editorial", aspectClass: "aspect-[4/5]" },
  { id: 6, src: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&q=85", title: "Crested Serpent Eagle", price: 85, likes: 456, views: "7.3k", species: "Eagle", license: "Commercial", aspectClass: "aspect-[3/4]" },
  { id: 7, src: "https://images.unsplash.com/photo-1504173010664-32509107de63?w=600&q=85", title: "Water Buffalo at Dusk", price: 55, likes: 298, views: "4.9k", species: "Water Buffalo", license: "Personal", aspectClass: "aspect-[16/9]" },
  { id: 8, src: "https://images.unsplash.com/photo-1468063397-6ac945fbf19f?w=600&q=85", title: "Fishing Eagle", price: 90, likes: 578, views: "8.9k", species: "Eagle", license: "Commercial", aspectClass: "aspect-[3/4]" },
  { id: 9, src: "https://images.unsplash.com/photo-1456926631375-92c8ce872def?w=600&q=85", title: "Tiger Reflection", price: 145, likes: 923, views: "14.7k", species: "Bengal Tiger", license: "Commercial", aspectClass: "aspect-[1/1]", featured: true },
  { id: 10, src: "https://images.unsplash.com/photo-1437622368342-7a3d73a34c8f?w=600&q=85", title: "Green Sea Turtle", price: 80, likes: 445, views: "7.1k", species: "Turtle", license: "Editorial", aspectClass: "aspect-[4/3]" },
  { id: 11, src: "https://images.unsplash.com/photo-1612825173281-9a193378527e?w=600&q=85", title: "Common Kingfisher", price: 70, likes: 334, views: "5.5k", species: "Kingfisher", license: "Personal", aspectClass: "aspect-[3/4]" },
  { id: 12, src: "https://images.unsplash.com/photo-1535083783855-aaab7bc64040?w=600&q=85", title: "Sundarbans Sunset", price: 130, likes: 810, views: "13.1k", species: "Landscape", license: "Commercial", aspectClass: "aspect-[2/3]" },
];

const LICENSES = ["All", "Commercial", "Editorial", "Personal"];
const SORT_OPTIONS = ["Most Popular", "Newest", "Price: Low to High", "Price: High to Low"];

// ─── Photo Card ──────────────────────────────────────────────────────────────
function PhotoCard({ photo }: { photo: Photo }) {
  const [liked, setLiked] = useState(false);
  return (
    <div className="masonry-item relative group cursor-pointer rounded-xl overflow-hidden bg-[#111]">
      <div className={`relative w-full ${photo.aspectClass}`}>
        <Image
          src={photo.src}
          alt={photo.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          unoptimized
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {photo.featured && (
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-amber-400 text-black text-xs font-bold px-2 py-0.5 rounded-full">
            <Award className="w-3 h-3" /> Featured
          </div>
        )}

        <button
          onClick={(e) => { e.stopPropagation(); setLiked(!liked); }}
          className={`absolute top-2.5 right-2.5 p-1.5 rounded-full backdrop-blur-sm transition-all ${liked ? "bg-red-500 text-white" : "bg-black/40 text-white/70 opacity-0 group-hover:opacity-100"}`}
        >
          <Heart className={`w-3.5 h-3.5 ${liked ? "fill-current" : ""}`} />
        </button>

        <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-1 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-300">
          <p className="text-white font-semibold text-sm truncate">{photo.title}</p>
          <div className="flex items-center justify-between mt-1.5">
            <div className="flex items-center gap-2 text-gray-400 text-xs">
              <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" /> {photo.views}</span>
              <span className="flex items-center gap-0.5"><Heart className="w-3 h-3" /> {photo.likes + (liked ? 1 : 0)}</span>
            </div>
            <button className="flex items-center gap-1 bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold px-2.5 py-1 rounded-lg transition-colors">
              <ShoppingCart className="w-3 h-3" /> ${photo.price}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Photos Tab ──────────────────────────────────────────────────────────────
function PhotosTab({ speciesTags }: { speciesTags: string[] }) {
  const allSpecies = ["All", ...Array.from(new Set(MOCK_PHOTOS.map((p) => p.species)))];
  const [species, setSpecies] = useState("All");
  const [license, setLicense] = useState("All");
  const [sort, setSort] = useState("Most Popular");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtered = MOCK_PHOTOS
    .filter((p) => species === "All" || p.species === species)
    .filter((p) => license === "All" || p.license === license)
    .sort((a, b) => {
      if (sort === "Price: Low to High") return a.price - b.price;
      if (sort === "Price: High to Low") return b.price - a.price;
      if (sort === "Most Popular") return b.likes - a.likes;
      return Number(b.id) - Number(a.id);
    });

  return (
    <div>
      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        {/* Species chips — scrollable */}
        <div className="flex items-center gap-2 flex-wrap">
          {allSpecies.map((s) => (
            <button
              key={s}
              onClick={() => setSpecies(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                species === s
                  ? "bg-amber-400 text-black"
                  : "bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:border-white/20"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* License filter */}
          <div className="relative group">
            <button className="flex items-center gap-1.5 bg-white/5 border border-white/10 hover:border-white/20 text-gray-400 hover:text-white rounded-lg px-3 py-1.5 text-xs transition-all">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {license === "All" ? "License" : license}
              <ChevronDown className="w-3 h-3" />
            </button>
            <div className="absolute right-0 top-full mt-1 w-36 bg-[#1a1a1a] border border-white/10 rounded-xl overflow-hidden z-10 hidden group-hover:block">
              {LICENSES.map((l) => (
                <button
                  key={l}
                  onClick={() => setLicense(l)}
                  className={`w-full text-left px-3 py-2 text-xs transition-colors ${license === l ? "text-amber-400 bg-amber-400/5" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          {/* Sort */}
          <div className="relative group">
            <button className="flex items-center gap-1.5 bg-white/5 border border-white/10 hover:border-white/20 text-gray-400 hover:text-white rounded-lg px-3 py-1.5 text-xs transition-all">
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sort}
              <ChevronDown className="w-3 h-3" />
            </button>
            <div className="absolute right-0 top-full mt-1 w-44 bg-[#1a1a1a] border border-white/10 rounded-xl overflow-hidden z-10 hidden group-hover:block">
              {SORT_OPTIONS.map((o) => (
                <button
                  key={o}
                  onClick={() => setSort(o)}
                  className={`w-full text-left px-3 py-2 text-xs transition-colors ${sort === o ? "text-amber-400 bg-amber-400/5" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Active filters */}
      {(species !== "All" || license !== "All") && (
        <div className="flex items-center gap-2 mb-4">
          <span className="text-gray-500 text-xs">Active:</span>
          {species !== "All" && (
            <span className="flex items-center gap-1 bg-amber-400/10 border border-amber-400/25 text-amber-400 text-xs px-2.5 py-0.5 rounded-full">
              {species}
              <button onClick={() => setSpecies("All")}><X className="w-3 h-3" /></button>
            </span>
          )}
          {license !== "All" && (
            <span className="flex items-center gap-1 bg-amber-400/10 border border-amber-400/25 text-amber-400 text-xs px-2.5 py-0.5 rounded-full">
              {license}
              <button onClick={() => setLicense("All")}><X className="w-3 h-3" /></button>
            </span>
          )}
        </div>
      )}

      {/* Results count */}
      <p className="text-gray-500 text-xs mb-4">{filtered.length} photo{filtered.length !== 1 ? "s" : ""}</p>

      {/* Masonry */}
      {filtered.length > 0 ? (
        <div className="masonry-grid">
          {filtered.map((p) => <PhotoCard key={p.id} photo={p} />)}
        </div>
      ) : (
        <div className="flex flex-col items-center py-20 text-center">
          <ImageIcon className="w-10 h-10 text-gray-700 mb-3" />
          <p className="text-gray-500 text-sm">No photos match these filters.</p>
          <button onClick={() => { setSpecies("All"); setLicense("All"); }} className="text-amber-400 text-xs mt-2 hover:underline">
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

// ─── About Tab ───────────────────────────────────────────────────────────────
function AboutTab({ profile }: { profile: Profile }) {
  return (
    <div className="max-w-2xl space-y-8">
      {/* Bio */}
      {profile.bio && (
        <div>
          <h3 className="text-white font-bold text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
            <User className="w-4 h-4 text-amber-400" /> About
          </h3>
          <p className="text-gray-300 text-sm leading-relaxed">{profile.bio}</p>
        </div>
      )}

      {/* Gear */}
      {profile.gear_list && (
        <div>
          <h3 className="text-white font-bold text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
            <Camera className="w-4 h-4 text-amber-400" /> Equipment
          </h3>
          <p className="text-gray-300 text-sm leading-relaxed">{profile.gear_list}</p>
        </div>
      )}

      {/* Species specialisation */}
      {profile.species_tags && profile.species_tags.length > 0 && (
        <div>
          <h3 className="text-white font-bold text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-400" /> Species Specialisation
          </h3>
          <div className="flex flex-wrap gap-2">
            {profile.species_tags.map((tag) => (
              <span key={tag} className="bg-white/5 border border-white/10 text-gray-300 text-xs px-3 py-1.5 rounded-full">
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Awards */}
      {profile.awards && profile.awards.length > 0 && (
        <div>
          <h3 className="text-white font-bold text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" /> Awards & Recognition
          </h3>
          <ul className="space-y-2">
            {profile.awards.map((award, i) => (
              <li key={i} className="flex items-start gap-2.5 text-gray-300 text-sm">
                <div className="w-1.5 h-1.5 bg-amber-400 rounded-full mt-1.5 flex-shrink-0" />
                {award}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Publications */}
      {profile.publications && profile.publications.length > 0 && (
        <div>
          <h3 className="text-white font-bold text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-400" /> Publications
          </h3>
          <ul className="space-y-2">
            {profile.publications.map((pub, i) => (
              <li key={i} className="flex items-start gap-2.5 text-gray-300 text-sm">
                <div className="w-1.5 h-1.5 bg-amber-400 rounded-full mt-1.5 flex-shrink-0" />
                {pub}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Social & Links */}
      <div>
        <h3 className="text-white font-bold text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
          <Globe className="w-4 h-4 text-amber-400" /> Links
        </h3>
        <div className="space-y-2">
          {profile.portfolio_url && (
            <a href={profile.portfolio_url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2.5 text-gray-400 hover:text-white text-sm transition-colors group">
              <Globe className="w-4 h-4 text-gray-600 group-hover:text-amber-400 transition-colors" />
              Portfolio Website
              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </a>
          )}
          {profile.instagram_url && (
            <a href={profile.instagram_url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2.5 text-gray-400 hover:text-white text-sm transition-colors group">
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-gray-600 group-hover:text-pink-400 fill-current transition-colors">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
              Instagram
              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </a>
          )}
          {profile.twitter_url && (
            <a href={profile.twitter_url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2.5 text-gray-400 hover:text-white text-sm transition-colors group">
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-gray-600 group-hover:text-sky-400 fill-current transition-colors">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.742l7.74-8.855L1.254 2.25H8.08l4.253 5.622 5.911-5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              X / Twitter
              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </a>
          )}
          {profile.website_url && (
            <a href={profile.website_url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2.5 text-gray-400 hover:text-white text-sm transition-colors group">
              <ExternalLink className="w-4 h-4 text-gray-600 group-hover:text-amber-400 transition-colors" />
              Personal Website
              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </a>
          )}
          {!profile.portfolio_url && !profile.instagram_url && !profile.twitter_url && !profile.website_url && (
            <p className="text-gray-600 text-sm">No links added yet.</p>
          )}
        </div>
      </div>

      {/* Member since */}
      <div className="pt-4 border-t border-white/5">
        <p className="text-gray-600 text-xs">
          Member since {new Date(profile.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </p>
      </div>
    </div>
  );
}

// ─── Placeholder tabs ────────────────────────────────────────────────────────
function PlaceholderTab({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <FolderOpen className="w-10 h-10 text-gray-700 mb-3" />
      <p className="text-gray-500 text-sm">No {label.toLowerCase()} yet.</p>
    </div>
  );
}

// ─── Main Profile Client ─────────────────────────────────────────────────────
const TABS = ["Photos", "Articles", "Projects", "About"] as const;
type Tab = typeof TABS[number];

export default function ProfileClient({ profile }: { profile: Profile }) {
  const [activeTab, setActiveTab] = useState<Tab>("Photos");
  const [following, setFollowing] = useState(false);

  const displayName = profile.full_name ?? "Photographer";
  const handle = profile.username ? `@${profile.username}` : "";

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Navbar />

      {/* ── Cover ─────────────────────────────────────────────────────── */}
      <div className="relative h-72 sm:h-96 w-full mt-16">
        {profile.cover_url ? (
          <Image
            src={profile.cover_url}
            alt="Cover"
            fill
            className="object-cover"
            unoptimized
            priority
          />
        ) : (
          /* Gradient fallback cover */
          <div className="absolute inset-0 bg-gradient-to-br from-[#1a1200] via-[#0f0a00] to-[#0a0a0a]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.15),transparent_60%)]" />
            <div className="absolute inset-0 opacity-10"
              style={{ backgroundImage: "url(https://images.unsplash.com/photo-1549366021-9f761d040a94?w=1600&q=40)", backgroundSize: "cover", backgroundPosition: "center" }} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/30 to-transparent" />
      </div>

      {/* ── Profile header ────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative -mt-20 pb-0">
          <div className="flex flex-col sm:flex-row sm:items-end gap-5">
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              <div className="w-32 h-32 rounded-2xl overflow-hidden ring-4 ring-[#0a0a0a] bg-[#111]">
                {profile.avatar_url ? (
                  <Image src={profile.avatar_url} alt={displayName} fill className="object-cover" unoptimized />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                    <span className="text-black font-black text-4xl">
                      {displayName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              {/* Verified badge */}
              {profile.status === "active" && (
                <div className="absolute -bottom-1.5 -right-1.5 w-8 h-8 bg-[#0a0a0a] rounded-full flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-amber-400 fill-amber-400/20" />
                </div>
              )}
            </div>

            {/* Name + actions */}
            <div className="flex-1 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-black text-white">{displayName}</h1>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${
                    profile.status === "active"
                      ? "bg-amber-400/10 text-amber-400 border-amber-400/25"
                      : "bg-orange-500/10 text-orange-400 border-orange-500/25"
                  }`}>
                    {profile.status === "active" ? "Verified Photographer" : "Pending Review"}
                  </span>
                </div>
                <p className="text-gray-500 text-sm mt-0.5">{handle}</p>
                {profile.location && (
                  <p className="flex items-center gap-1 text-gray-400 text-sm mt-1.5">
                    <MapPin className="w-3.5 h-3.5" /> {profile.location}
                  </p>
                )}
                {profile.species_tags && profile.species_tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {profile.species_tags.slice(0, 4).map((tag) => (
                      <span key={tag} className="text-gray-500 text-xs bg-white/5 border border-white/8 rounded-full px-2.5 py-0.5">
                        {tag}
                      </span>
                    ))}
                    {profile.species_tags.length > 4 && (
                      <span className="text-gray-600 text-xs px-1">+{profile.species_tags.length - 4} more</span>
                    )}
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFollowing(!following)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    following
                      ? "bg-white/10 border border-white/20 text-white"
                      : "bg-amber-400 hover:bg-amber-300 text-black"
                  }`}
                >
                  <Bell className="w-4 h-4" />
                  {following ? "Following" : "Follow"}
                </button>
                <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-all">
                  <ExternalLink className="w-4 h-4" /> Hire Me
                </button>
                <button className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-gray-400 hover:text-white transition-all">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* ── Stats bar ─────────────────────────────────────────────── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-0 mt-8 bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
            {[
              { label: "Photos", value: MOCK_PHOTOS.length },
              { label: "Followers", value: (profile.followers_count ?? 0).toLocaleString() },
              { label: "Total Sales", value: profile.total_sales ?? 0 },
              {
                label: "Rating",
                value: profile.rating > 0
                  ? (
                    <span className="flex items-center justify-center gap-1">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      {Number(profile.rating).toFixed(1)}
                    </span>
                  )
                  : "—",
              },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className={`flex flex-col items-center py-5 ${i < 3 ? "border-r border-white/8" : ""}`}
              >
                <div className="text-white font-black text-2xl">{stat.value}</div>
                <div className="text-gray-500 text-xs uppercase tracking-widest mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Tabs ──────────────────────────────────────────────────────── */}
        <div className="sticky top-16 z-30 bg-[#0a0a0a]/95 backdrop-blur-md -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 border-b border-white/8 mt-8">
          <div className="flex items-center gap-0">
            {TABS.map((tab) => {
              const Icon = tab === "Photos" ? Camera : tab === "Articles" ? BookOpen : tab === "Projects" ? FolderOpen : User;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex items-center gap-2 px-5 py-4 text-sm font-medium transition-all relative ${
                    activeTab === tab ? "text-white" : "text-gray-500 hover:text-gray-300"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab}
                  {activeTab === tab && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-400 rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Tab content ───────────────────────────────────────────────── */}
        <div className="py-10">
          {activeTab === "Photos" && <PhotosTab speciesTags={profile.species_tags ?? []} />}
          {activeTab === "Articles" && <PlaceholderTab label="Articles" />}
          {activeTab === "Projects" && <PlaceholderTab label="Projects" />}
          {activeTab === "About" && <AboutTab profile={profile} />}
        </div>
      </div>

      <Footer />
    </div>
  );
}
