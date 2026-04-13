"use client";

import { useState } from "react";
import Image from "next/image";
import { Heart, ShoppingCart, Eye, Award } from "lucide-react";

interface Photo {
  id: number;
  src: string;
  title: string;
  photographer: string;
  location: string;
  price: number;
  likes: number;
  views: string;
  featured?: boolean;
  aspectClass: string;
}

const photos: Photo[] = [
  {
    id: 1,
    src: "https://images.unsplash.com/photo-1549366021-9f761d040a94?w=600&q=85",
    title: "Royal Bengal Tiger",
    photographer: "Rafiq Islam",
    location: "Sundarbans",
    price: 120,
    likes: 847,
    views: "12.4k",
    featured: true,
    aspectClass: "aspect-[3/4]",
  },
  {
    id: 2,
    src: "https://images.unsplash.com/photo-1444464666168-49d633b86797?w=600&q=85",
    title: "Kingfisher at Dawn",
    photographer: "Nadia Hossain",
    location: "Sylhet",
    price: 75,
    likes: 523,
    views: "8.1k",
    aspectClass: "aspect-[4/3]",
  },
  {
    id: 3,
    src: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=85",
    title: "Irrawaddy Dolphin",
    photographer: "Karim Uddin",
    location: "Kaptai Lake",
    price: 95,
    likes: 634,
    views: "9.8k",
    aspectClass: "aspect-[1/1]",
  },
  {
    id: 4,
    src: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600&q=85",
    title: "Mangrove at Twilight",
    photographer: "Sabrina Ahmed",
    location: "Sundarbans",
    price: 110,
    likes: 712,
    views: "11.2k",
    featured: true,
    aspectClass: "aspect-[2/3]",
  },
  {
    id: 5,
    src: "https://images.unsplash.com/photo-1462275646964-a0e3386b89fa?w=600&q=85",
    title: "Spotted Deer Herd",
    photographer: "Tariq Hasan",
    location: "Teknaf",
    price: 65,
    likes: 389,
    views: "6.2k",
    aspectClass: "aspect-[4/5]",
  },
  {
    id: 6,
    src: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&q=85",
    title: "Crested Serpent Eagle",
    photographer: "Fahmida Begum",
    location: "Chattogram",
    price: 85,
    likes: 456,
    views: "7.3k",
    aspectClass: "aspect-[3/4]",
  },
  {
    id: 7,
    src: "https://images.unsplash.com/photo-1504173010664-32509107de63?w=600&q=85",
    title: "Water Buffalo at Dusk",
    photographer: "Iqbal Mahmud",
    location: "Barisal",
    price: 55,
    likes: 298,
    views: "4.9k",
    aspectClass: "aspect-[16/9]",
  },
  {
    id: 8,
    src: "https://images.unsplash.com/photo-1468063397-6ac945fbf19f?w=600&q=85",
    title: "Fishing Eagle",
    photographer: "Mehreen Sultana",
    location: "Padma River",
    price: 90,
    likes: 578,
    views: "8.9k",
    aspectClass: "aspect-[3/4]",
  },
  {
    id: 9,
    src: "https://images.unsplash.com/photo-1456926631375-92c8ce872def?w=600&q=85",
    title: "Tiger Reflection",
    photographer: "Rafiq Islam",
    location: "Sundarbans",
    price: 145,
    likes: 923,
    views: "14.7k",
    featured: true,
    aspectClass: "aspect-[1/1]",
  },
  {
    id: 10,
    src: "https://images.unsplash.com/photo-1437622368342-7a3d73a34c8f?w=600&q=85",
    title: "Green Sea Turtle",
    photographer: "Nadia Hossain",
    location: "Cox's Bazar",
    price: 80,
    likes: 445,
    views: "7.1k",
    aspectClass: "aspect-[4/3]",
  },
  {
    id: 11,
    src: "https://images.unsplash.com/photo-1612825173281-9a193378527e?w=600&q=85",
    title: "Common Kingfisher",
    photographer: "Tariq Hasan",
    location: "Haor Region",
    price: 70,
    likes: 334,
    views: "5.5k",
    aspectClass: "aspect-[3/4]",
  },
  {
    id: 12,
    src: "https://images.unsplash.com/photo-1535083783855-aaab7bc64040?w=600&q=85",
    title: "Sundarbans Sunset",
    photographer: "Sabrina Ahmed",
    location: "Sundarbans",
    price: 130,
    likes: 810,
    views: "13.1k",
    aspectClass: "aspect-[2/3]",
  },
];

const categories = ["All", "Tigers", "Birds", "Dolphins", "Reptiles", "Landscapes", "Insects"];

function PhotoCard({ photo }: { photo: Photo }) {
  const [liked, setLiked] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className={`masonry-item relative group cursor-pointer rounded-xl overflow-hidden bg-[#111] ${photo.aspectClass}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative w-full h-full">
        <Image
          src={photo.src}
          alt={photo.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          unoptimized
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />

        {/* Gradient overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Featured badge */}
        {photo.featured && (
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-amber-400 text-black text-xs font-bold px-2 py-0.5 rounded-full">
            <Award className="w-3 h-3" />
            Featured
          </div>
        )}

        {/* Like button */}
        <button
          onClick={(e) => { e.stopPropagation(); setLiked(!liked); }}
          className={`absolute top-2.5 right-2.5 p-2 rounded-full backdrop-blur-sm transition-all duration-200 ${
            liked
              ? "bg-red-500 text-white"
              : "bg-black/40 text-white/70 opacity-0 group-hover:opacity-100 hover:text-red-400"
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${liked ? "fill-current" : ""}`} />
        </button>

        {/* Bottom info */}
        <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-1 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-300">
          <p className="text-white font-semibold text-sm leading-tight truncate">{photo.title}</p>
          <p className="text-gray-300 text-xs mt-0.5 truncate">by {photo.photographer}</p>
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-2 text-gray-400 text-xs">
              <span className="flex items-center gap-0.5">
                <Eye className="w-3 h-3" /> {photo.views}
              </span>
              <span className="flex items-center gap-0.5">
                <Heart className="w-3 h-3" /> {photo.likes + (liked ? 1 : 0)}
              </span>
            </div>
            <button className="flex items-center gap-1 bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold px-2.5 py-1 rounded-lg transition-colors">
              <ShoppingCart className="w-3 h-3" />
              ${photo.price}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PhotoGrid() {
  const [activeCategory, setActiveCategory] = useState("All");

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      {/* Section header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Explore the Wild
          </h2>
          <p className="text-gray-400 mt-2">Stunning wildlife captured across Bangladesh</p>
        </div>
        <a href="#" className="text-amber-400 hover:text-amber-300 text-sm font-medium flex items-center gap-1 transition-colors self-start sm:self-auto">
          View all photos <span aria-hidden>→</span>
        </a>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 flex-wrap mb-8">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
              activeCategory === cat
                ? "bg-amber-400 text-black"
                : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/10"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Masonry grid */}
      <div className="masonry-grid">
        {photos.map((photo) => (
          <PhotoCard key={photo.id} photo={photo} />
        ))}
      </div>

      {/* Load more */}
      <div className="flex justify-center mt-12">
        <button className="group flex items-center gap-2 border border-white/15 hover:border-amber-400/50 text-gray-300 hover:text-white px-8 py-3 rounded-full text-sm font-medium transition-all duration-200 hover:bg-amber-400/5">
          Load more photos
          <span className="group-hover:translate-x-0.5 transition-transform">→</span>
        </button>
      </div>
    </section>
  );
}
