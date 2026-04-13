"use client";

import { useState } from "react";
import { Search, ArrowRight, TrendingUp } from "lucide-react";
import Image from "next/image";

const heroImages = [
  {
    src: "https://images.unsplash.com/photo-1549366021-9f761d040a94?w=800&q=80",
    alt: "Bengal Tiger in Sundarbans",
  },
  {
    src: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
    alt: "Irrawaddy Dolphin",
  },
  {
    src: "https://images.unsplash.com/photo-1444464666168-49d633b86797?w=800&q=80",
    alt: "Kingfisher Bird Bangladesh",
  },
];

const trendingTags = ["Bengal Tiger", "Sundarbans", "Kingfisher", "Irrawaddy Dolphin", "Spotted Deer"];

export default function Hero() {
  const [activeImg, setActiveImg] = useState(0);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          src="https://images.unsplash.com/photo-1549366021-9f761d040a94?w=1600&q=80"
          alt="Bengal Tiger"
          fill
          className="object-cover opacity-30"
          priority
          unoptimized
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/60 via-[#0a0a0a]/40 to-[#0a0a0a]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a]/80 via-transparent to-[#0a0a0a]/60" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 w-full">
        <div className="max-w-3xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-amber-400/10 border border-amber-400/30 rounded-full px-4 py-1.5 mb-8">
            <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
            <span className="text-amber-400 text-sm font-medium">Bangladesh's #1 Wildlife Photography Marketplace</span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[1.05] tracking-tight text-white mb-6">
            Bangladesh Wildlife{" "}
            <span className="bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-transparent">
              Through the Lens
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-gray-300 mb-10 max-w-xl leading-relaxed">
            Discover breathtaking wildlife photography from the Sundarbans to the Chittagong Hill Tracts.
            Support local photographers. Own world-class art.
          </p>

          {/* Search */}
          <div className="flex items-center gap-3 bg-white/8 backdrop-blur-sm border border-white/15 rounded-2xl px-5 py-4 max-w-xl mb-8 group hover:border-amber-400/40 transition-colors">
            <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search tigers, dolphins, mangroves…"
              className="bg-transparent outline-none text-white placeholder-gray-500 text-base w-full"
            />
            <button className="bg-amber-400 hover:bg-amber-300 text-black font-semibold text-sm px-4 py-2 rounded-xl flex-shrink-0 transition-colors flex items-center gap-1.5">
              Search <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Trending Tags */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-gray-500 text-sm mr-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Trending:</span>
            </div>
            {trendingTags.map((tag) => (
              <button
                key={tag}
                className="text-gray-400 hover:text-white border border-white/10 hover:border-white/25 bg-white/5 hover:bg-white/10 rounded-full px-3 py-1 text-xs transition-all"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="absolute bottom-12 right-8 hidden lg:flex items-center gap-8">
          {[
            { value: "2,400+", label: "Photos" },
            { value: "180+", label: "Photographers" },
            { value: "50+", label: "Species" },
          ].map((stat) => (
            <div key={stat.label} className="text-right">
              <div className="text-2xl font-black text-white">{stat.value}</div>
              <div className="text-gray-500 text-xs uppercase tracking-widest mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 animate-bounce">
        <div className="w-px h-8 bg-gradient-to-b from-white/0 to-white/30" />
        <div className="w-1.5 h-1.5 bg-white/30 rounded-full" />
      </div>
    </section>
  );
}
