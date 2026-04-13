"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, ImageIcon, ShoppingBag, Briefcase,
  BookOpen, BarChart2, Settings, LogOut, Menu, X,
} from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  badge?: number;
}

interface AdminSidebarProps {
  badges: { photographers: number; photos: number; projects: number };
  adminName: string;
}

export default function AdminSidebar({ badges, adminName }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav: NavItem[] = [
    { href: "/admin",              label: "Overview",       icon: LayoutDashboard },
    { href: "/admin/photographers",label: "Photographers",  icon: Users,       badge: badges.photographers },
    { href: "/admin/photos",       label: "Photos Queue",   icon: ImageIcon,   badge: badges.photos },
    { href: "/admin/orders",       label: "Orders",         icon: ShoppingBag },
    { href: "/admin/projects",     label: "Projects",       icon: Briefcase,   badge: badges.projects },
    { href: "/admin/articles",     label: "Articles",       icon: BookOpen },
    { href: "/admin/revenue",      label: "Revenue",        icon: BarChart2 },
    { href: "/admin/settings",     label: "Settings",       icon: Settings },
  ];

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/8">
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
            <span className="text-black font-black text-sm">P</span>
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-none">PixelsBee</p>
            <p className="text-amber-400 text-xs">Admin Panel</p>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon, badge }) => {
          const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors group ${
                active
                  ? "bg-amber-400/15 text-amber-400"
                  : "text-gray-400 hover:bg-white/6 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </span>
              {badge !== undefined && badge > 0 && (
                <span className="bg-red-500 text-white text-xs font-black px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom: admin user + sign out */}
      <div className="px-3 py-4 border-t border-white/8 space-y-1">
        <div className="px-3 py-2 flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-amber-400/20 flex items-center justify-center text-amber-400 font-bold text-xs shrink-0">
            {adminName.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="text-white text-xs font-semibold truncate">{adminName}</p>
            <p className="text-red-400 text-xs">Admin</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-500 hover:bg-white/6 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sign out
        </button>
        <Link
          href="/"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-600 hover:text-gray-300 transition-colors"
        >
          ← Back to site
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-[#0d0d0d] border-r border-white/8 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between bg-[#0d0d0d] border-b border-white/8 px-4 py-3">
        <Link href="/admin" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
            <span className="text-black font-black text-xs">P</span>
          </div>
          <span className="text-white font-bold text-sm">Admin</span>
        </Link>
        <button onClick={() => setMobileOpen(!mobileOpen)} className="text-gray-400 hover:text-white p-1">
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-30 flex">
          <div className="w-64 bg-[#0d0d0d] border-r border-white/8 flex flex-col mt-14">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}
    </>
  );
}
