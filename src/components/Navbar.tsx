"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Menu,
  X,
  LayoutDashboard,
  User,
  Settings,
  LogOut,
  Clock,
  Upload,
  ChevronDown,
} from "lucide-react";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";

function UserAvatar({ name, avatarUrl }: { name: string | null; avatarUrl: string | null }) {
  if (avatarUrl) {
    return (
      <div className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-white/10">
        <Image src={avatarUrl} alt={name ?? "User"} width={32} height={32} className="object-cover" unoptimized />
      </div>
    );
  }
  const initials = (name ?? "?")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
      <span className="text-black font-bold text-xs">{initials}</span>
    </div>
  );
}

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSignOut = async () => {
    setDropdownOpen(false);
    await signOut();
    router.push("/");
  };

  const statusBadge =
    profile?.role === "photographer" && profile?.status === "pending" ? (
      <span className="flex items-center gap-1 bg-amber-400/10 border border-amber-400/25 text-amber-400 text-xs px-2 py-0.5 rounded-full">
        <Clock className="w-3 h-3" /> Pending review
      </span>
    ) : null;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-md border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <span className="text-black font-black text-sm">P</span>
            </div>
            <span className="text-white font-bold text-xl tracking-tight">
              Pixels<span className="text-amber-400">Bee</span>
            </span>
          </Link>

          {/* Search Bar — desktop */}
          <div className="hidden md:flex flex-1 max-w-md mx-8">
            <div
              className={`flex items-center gap-2 w-full bg-white/5 rounded-full px-4 py-2 border transition-all duration-200 ${
                searchFocused ? "border-amber-400/60" : "border-white/10"
              }`}
            >
              <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Search wildlife, photographers, tags…"
                className="bg-transparent outline-none text-sm text-white placeholder-gray-500 w-full"
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
              />
            </div>
          </div>

          {/* Right side — desktop */}
          <div className="hidden md:flex items-center gap-5">
            <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">Discover</a>
            <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">Photographers</a>

            {user && profile ? (
              <>
                {/* Upload button — only active photographers */}
                {profile.role === "photographer" && profile.status === "active" && (
                  <button className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm px-3 py-1.5 rounded-full transition-colors">
                    <Upload className="w-3.5 h-3.5" /> Upload
                  </button>
                )}

                {statusBadge}

                {/* Avatar dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                  >
                    <UserAvatar name={profile.full_name} avatarUrl={profile.avatar_url} />
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 top-full mt-2 w-60 bg-[#161616] border border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50">
                      {/* User info */}
                      <div className="px-4 py-3 border-b border-white/8">
                        <p className="text-white font-semibold text-sm truncate">{profile.full_name}</p>
                        <p className="text-gray-500 text-xs truncate">{user.email}</p>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            profile.role === "admin"
                              ? "bg-purple-500/15 text-purple-400 border border-purple-500/25"
                              : profile.role === "photographer"
                              ? "bg-amber-400/10 text-amber-400 border border-amber-400/20"
                              : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          }`}>
                            {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
                          </span>
                          {profile.status === "pending" && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">
                              Pending
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Menu items */}
                      <div className="py-1.5">
                        {[
                          { icon: User, label: "My Profile", href: "/profile" },
                          { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
                          { icon: Settings, label: "Settings", href: "/settings" },
                        ].map(({ icon: Icon, label, href }) => (
                          <Link
                            key={label}
                            href={href}
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 text-sm transition-colors"
                          >
                            <Icon className="w-4 h-4 text-gray-500" />
                            {label}
                          </Link>
                        ))}
                      </div>

                      <div className="border-t border-white/8 py-1.5">
                        <button
                          onClick={handleSignOut}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-red-400 hover:text-red-300 hover:bg-red-500/5 text-sm transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="w-px h-4 bg-white/10" />
                <Link href="/login" className="text-gray-300 hover:text-white text-sm transition-colors">
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="bg-amber-400 hover:bg-amber-300 text-black text-sm font-semibold px-4 py-2 rounded-full transition-colors"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden text-gray-400 hover:text-white"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden bg-[#111] border-t border-white/5 px-4 py-4 space-y-4">
          <div className="flex items-center gap-2 bg-white/5 rounded-full px-4 py-2 border border-white/10">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search…"
              className="bg-transparent outline-none text-sm text-white placeholder-gray-500 w-full"
            />
          </div>
          <div className="flex flex-col gap-3 text-sm">
            <a href="#" className="text-gray-300 hover:text-white transition-colors">Discover</a>
            <a href="#" className="text-gray-300 hover:text-white transition-colors">Photographers</a>
          </div>

          {user && profile ? (
            <div className="pt-2 border-t border-white/8 space-y-3">
              <div className="flex items-center gap-3">
                <UserAvatar name={profile.full_name} avatarUrl={profile.avatar_url} />
                <div>
                  <p className="text-white text-sm font-medium">{profile.full_name}</p>
                  <p className="text-gray-500 text-xs">{user.email}</p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Link href="/profile" onClick={() => setMenuOpen(false)} className="text-gray-300 hover:text-white text-sm transition-colors flex items-center gap-2">
                  <User className="w-4 h-4" /> My Profile
                </Link>
                <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="text-gray-300 hover:text-white text-sm transition-colors flex items-center gap-2">
                  <LayoutDashboard className="w-4 h-4" /> Dashboard
                </Link>
              </div>
              <button
                onClick={handleSignOut}
                className="w-full border border-red-500/20 text-red-400 text-sm py-2 rounded-full hover:bg-red-500/5 transition-colors flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </div>
          ) : (
            <div className="flex gap-3 pt-2">
              <Link href="/login" className="flex-1 text-center border border-white/20 text-white text-sm py-2 rounded-full hover:bg-white/5 transition-colors">
                Log in
              </Link>
              <Link href="/signup" className="flex-1 text-center bg-amber-400 text-black text-sm font-semibold py-2 rounded-full hover:bg-amber-300 transition-colors">
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
