import Image from "next/image";
import { MapPin, Award, ImageIcon, Star } from "lucide-react";

const photographers = [
  {
    id: 1,
    name: "Rafiq Islam",
    handle: "@rafiqislam",
    location: "Khulna, Bangladesh",
    specialty: "Big Cats & Predators",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
    cover: "https://images.unsplash.com/photo-1549366021-9f761d040a94?w=800&q=70",
    photos: 247,
    followers: "18.4k",
    rating: 4.9,
    sales: 312,
    verified: true,
    badge: "Elite",
  },
  {
    id: 2,
    name: "Nadia Hossain",
    handle: "@nadiahossain",
    location: "Sylhet, Bangladesh",
    specialty: "Birds & Avifauna",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
    cover: "https://images.unsplash.com/photo-1444464666168-49d633b86797?w=800&q=70",
    photos: 183,
    followers: "12.1k",
    rating: 4.8,
    sales: 218,
    verified: true,
    badge: "Pro",
  },
  {
    id: 3,
    name: "Karim Uddin",
    handle: "@karimuddin",
    location: "Rangamati, Bangladesh",
    specialty: "Marine & Aquatic Life",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80",
    cover: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=70",
    photos: 156,
    followers: "9.7k",
    rating: 4.7,
    sales: 174,
    verified: true,
    badge: "Pro",
  },
  {
    id: 4,
    name: "Sabrina Ahmed",
    handle: "@sabrinaahmed",
    location: "Dhaka, Bangladesh",
    specialty: "Landscape & Habitat",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80",
    cover: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&q=70",
    photos: 204,
    followers: "15.2k",
    rating: 4.9,
    sales: 289,
    verified: true,
    badge: "Elite",
  },
];

const badgeColors: Record<string, string> = {
  Elite: "bg-amber-400 text-black",
  Pro: "bg-blue-500 text-white",
};

export default function FeaturedPhotographers() {
  return (
    <section className="bg-[#0d0d0d] py-20 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Featured Photographers
            </h2>
            <p className="text-gray-400 mt-2">Meet Bangladesh's finest wildlife photographers</p>
          </div>
          <a href="#" className="text-amber-400 hover:text-amber-300 text-sm font-medium flex items-center gap-1 transition-colors self-start sm:self-auto">
            View all photographers <span aria-hidden>→</span>
          </a>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {photographers.map((p) => (
            <div
              key={p.id}
              className="group bg-[#111] rounded-2xl overflow-hidden border border-white/5 hover:border-white/15 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50 cursor-pointer"
            >
              {/* Cover image */}
              <div className="relative h-32 overflow-hidden">
                <Image
                  src={p.cover}
                  alt={p.specialty}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500 opacity-70"
                  unoptimized
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-transparent to-transparent" />

                {/* Badge */}
                <div className={`absolute top-3 right-3 flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${badgeColors[p.badge]}`}>
                  <Award className="w-3 h-3" />
                  {p.badge}
                </div>
              </div>

              {/* Avatar + info */}
              <div className="px-4 pb-4">
                {/* Avatar */}
                <div className="flex items-end justify-between -mt-8 mb-3">
                  <div className="relative w-16 h-16 rounded-2xl overflow-hidden ring-2 ring-[#111] ring-offset-0">
                    <Image
                      src={p.avatar}
                      alt={p.name}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                  {p.verified && (
                    <div className="flex items-center gap-0.5 text-amber-400 bg-amber-400/10 border border-amber-400/20 rounded-full px-2 py-0.5 text-xs">
                      <Star className="w-3 h-3 fill-current" />
                      {p.rating}
                    </div>
                  )}
                </div>

                <h3 className="text-white font-bold text-base leading-tight">{p.name}</h3>
                <p className="text-gray-500 text-xs mb-1">{p.handle}</p>
                <p className="text-amber-400/80 text-xs font-medium mb-2">{p.specialty}</p>
                <div className="flex items-center gap-1 text-gray-500 text-xs mb-4">
                  <MapPin className="w-3 h-3" />
                  {p.location}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 mb-4 py-3 border-t border-white/5">
                  {[
                    { label: "Photos", value: p.photos },
                    { label: "Followers", value: p.followers },
                    { label: "Sales", value: p.sales },
                  ].map((stat) => (
                    <div key={stat.label} className="text-center">
                      <div className="text-white font-bold text-sm">{stat.value}</div>
                      <div className="text-gray-600 text-xs">{stat.label}</div>
                    </div>
                  ))}
                </div>

                <button className="w-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white text-sm font-medium py-2 rounded-xl transition-all duration-200 flex items-center justify-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  View Portfolio
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* CTA Banner */}
        <div className="mt-16 bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border border-amber-400/20 rounded-2xl p-8 sm:p-12 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-2xl sm:text-3xl font-black text-white mb-2">
              Are you a wildlife photographer?
            </h3>
            <p className="text-gray-400 max-w-md">
              Join PixelsBee and sell your wildlife photos to a global audience. Keep 80% of every sale.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
            <button className="bg-amber-400 hover:bg-amber-300 text-black font-bold px-6 py-3 rounded-xl transition-colors whitespace-nowrap">
              Start Selling
            </button>
            <button className="border border-white/15 hover:border-white/30 text-white font-medium px-6 py-3 rounded-xl transition-colors whitespace-nowrap">
              Learn More
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
