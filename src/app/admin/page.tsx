import { createAdminClient } from "@/lib/supabase/admin";
import Link from "next/link";
import {
  Users, ImageIcon, ShoppingBag, DollarSign,
  TrendingUp, Clock, CheckCircle2, Briefcase,
} from "lucide-react";

export const metadata = { title: "Admin — PixelsBee" };

function StatCard({
  label, value, sub, icon: Icon, color, href,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; color: string; href?: string;
}) {
  const inner = (
    <div className={`bg-[#111] border border-white/8 rounded-2xl p-5 space-y-3 ${href ? "hover:border-white/15 transition-colors" : ""}`}>
      <div className="flex items-center justify-between">
        <p className="text-gray-500 text-xs font-medium uppercase tracking-wider">{label}</p>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-white font-black text-3xl">{value}</p>
      {sub && <p className="text-gray-600 text-xs">{sub}</p>}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

// Simple SVG bar chart
function BarChart({ data, label }: { data: { month: string; value: number }[]; label: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div>
      <p className="text-gray-500 text-xs mb-3 uppercase tracking-wider">{label}</p>
      <div className="flex items-end gap-1.5 h-24">
        {data.map((d) => (
          <div key={d.month} className="flex-1 flex flex-col items-center gap-1">
            <div
              className="w-full bg-amber-400/30 rounded-t-sm hover:bg-amber-400/50 transition-colors relative group"
              style={{ height: `${Math.max((d.value / max) * 88, 2)}px` }}
            >
              <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1a1a1a] border border-white/10 rounded px-1.5 py-0.5 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                ${d.value.toFixed(0)}
              </div>
            </div>
            <span className="text-gray-600 text-xs">{d.month}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function AdminOverviewPage() {
  const admin = createAdminClient();

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000).toISOString();

  const [
    { count: totalPhotographers },
    { count: totalBuyers },
    { count: totalPhotos },
    { count: pendingPhotographers },
    { count: pendingPhotos },
    { data: recentPurchases },
    { data: recentPrintOrders },
    { data: allPurchases },
    { data: allPrintOrders },
  ] = await Promise.all([
    admin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "photographer"),
    admin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "buyer"),
    admin.from("photos").select("*", { count: "exact", head: true }).eq("status", "approved"),
    admin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "photographer").eq("status", "pending"),
    admin.from("photos").select("*", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("purchases").select("id, amount_paid, created_at, license_type, photo:photos(title)").order("created_at", { ascending: false }).limit(5),
    admin.from("print_orders").select("id, selling_price, created_at, product_type, photo:photos(title)").order("created_at", { ascending: false }).limit(5),
    admin.from("purchases").select("amount_paid, created_at").eq("refunded", false).gte("created_at", thirtyDaysAgo),
    admin.from("print_orders").select("selling_price, created_at").eq("refunded", false).gte("created_at", thirtyDaysAgo),
  ]);

  const licenseRevenue = (allPurchases ?? []).reduce((s, p) => s + Number(p.amount_paid), 0);
  const printRevenue   = (allPrintOrders ?? []).reduce((s, o) => s + Number(o.selling_price), 0);
  const totalRevenue30d = licenseRevenue + printRevenue;

  // Build last 6 months revenue chart data
  const monthlyRevenue = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - i));
    const month = d.toLocaleString("default", { month: "short" });
    return { month, value: 0 };
  });

  // Recent activity combined
  type ActivityItem = { id: string; desc: string; amount?: number; time: string; type: "license" | "print" };
  const activity: ActivityItem[] = [
    ...((recentPurchases ?? []).map((p) => ({
      id: p.id,
      desc: `License sold — ${(p.photo as unknown as { title: string } | null)?.title ?? "Unknown"}`,
      amount: Number(p.amount_paid),
      time: p.created_at,
      type: "license" as const,
    }))),
    ...((recentPrintOrders ?? []).map((o) => ({
      id: o.id,
      desc: `Print order — ${o.product_type} · ${(o.photo as unknown as { title: string } | null)?.title ?? "Unknown"}`,
      amount: Number(o.selling_price),
      time: o.created_at,
      type: "print" as const,
    }))),
  ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 8);

  return (
    <div className="space-y-8 lg:pt-0 pt-14">
      <div>
        <h1 className="text-2xl font-black text-white">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-0.5">PixelsBee platform overview</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Photographers" value={totalPhotographers ?? 0} sub={`${pendingPhotographers} pending`}
          icon={Users} color="bg-blue-500/15 text-blue-400" href="/admin/photographers" />
        <StatCard label="Buyers" value={totalBuyers ?? 0} sub="registered"
          icon={Users} color="bg-purple-500/15 text-purple-400" />
        <StatCard label="Live Photos" value={totalPhotos ?? 0} sub={`${pendingPhotos} in queue`}
          icon={ImageIcon} color="bg-green-500/15 text-green-400" href="/admin/photos" />
        <StatCard label="Revenue (30d)" value={`$${totalRevenue30d.toFixed(0)}`} sub="licenses + prints"
          icon={DollarSign} color="bg-amber-400/15 text-amber-400" href="/admin/revenue" />
      </div>

      {/* Pending actions */}
      {(Number(pendingPhotographers) > 0 || Number(pendingPhotos) > 0) && (
        <div className="bg-amber-400/5 border border-amber-400/20 rounded-2xl p-5">
          <p className="text-amber-400 font-bold text-sm mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4" /> Action Required
          </p>
          <div className="flex flex-wrap gap-3">
            {Number(pendingPhotographers) > 0 && (
              <Link href="/admin/photographers" className="flex items-center gap-2 bg-amber-400/15 hover:bg-amber-400/25 text-amber-400 text-sm font-semibold px-4 py-2 rounded-xl transition-colors">
                <Users className="w-4 h-4" /> {pendingPhotographers} Photographer{Number(pendingPhotographers) !== 1 ? "s" : ""} pending approval
              </Link>
            )}
            {Number(pendingPhotos) > 0 && (
              <Link href="/admin/photos" className="flex items-center gap-2 bg-amber-400/15 hover:bg-amber-400/25 text-amber-400 text-sm font-semibold px-4 py-2 rounded-xl transition-colors">
                <ImageIcon className="w-4 h-4" /> {pendingPhotos} Photo{Number(pendingPhotos) !== 1 ? "s" : ""} awaiting review
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue chart */}
        <div className="bg-[#111] border border-white/8 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-white font-bold text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-400" /> Revenue (Last 6 Months)
            </p>
            <Link href="/admin/revenue" className="text-amber-400 text-xs hover:text-amber-300 transition-colors">View all →</Link>
          </div>
          <BarChart data={monthlyRevenue} label="" />
          <div className="flex items-center gap-6 mt-4 pt-4 border-t border-white/8 text-xs">
            <span className="flex items-center gap-1.5 text-gray-400">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              Licenses: <span className="text-white font-semibold">${licenseRevenue.toFixed(0)}</span>
            </span>
            <span className="flex items-center gap-1.5 text-gray-400">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
              Prints: <span className="text-white font-semibold">${printRevenue.toFixed(0)}</span>
            </span>
          </div>
        </div>

        {/* Recent activity */}
        <div className="bg-[#111] border border-white/8 rounded-2xl p-5">
          <p className="text-white font-bold text-sm mb-4 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-amber-400" /> Recent Activity
          </p>
          {activity.length === 0 ? (
            <p className="text-gray-600 text-sm text-center py-8">No orders yet.</p>
          ) : (
            <div className="space-y-3">
              {activity.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${item.type === "license" ? "bg-green-500/15" : "bg-purple-500/15"}`}>
                      {item.type === "license"
                        ? <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                        : <Briefcase className="w-3.5 h-3.5 text-purple-400" />}
                    </div>
                    <p className="text-gray-300 text-xs truncate">{item.desc}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-amber-400 text-xs font-semibold">${item.amount?.toFixed(2)}</p>
                    <p className="text-gray-600 text-xs">{new Date(item.time).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
