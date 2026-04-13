import { createAdminClient } from "@/lib/supabase/admin";
import { DollarSign, TrendingUp, ShoppingBag, Printer } from "lucide-react";
import RevenueClient from "./RevenueClient";

export const metadata = { title: "Revenue — Admin" };

export default async function AdminRevenuePage() {
  const admin = createAdminClient();

  const [
    { data: allPurchases },
    { data: allPrintOrders },
    { data: allProjects },
  ] = await Promise.all([
    admin.from("purchases").select("amount_paid, photographer_earnings, platform_fee, created_at, refunded").eq("refunded", false),
    admin.from("print_orders").select("selling_price, printful_cost, created_at, refunded").eq("refunded", false),
    admin.from("projects").select("budget, created_at, status").eq("status", "completed"),
  ]);

  const purchases = allPurchases ?? [];
  const printOrders = allPrintOrders ?? [];
  const projects = allProjects ?? [];

  // Totals
  const licenseRevenue = purchases.reduce((s, p) => s + Number(p.amount_paid), 0);
  const licensePlatformFee = purchases.reduce((s, p) => s + Number(p.platform_fee ?? 0), 0);
  const printRevenue = printOrders.reduce((s, o) => s + Number(o.selling_price), 0);
  const printPlatformFee = printOrders.reduce((s, o) => s + (Number(o.selling_price) - Number(o.printful_cost ?? 0)) * 0.20, 0);
  const projectRevenue = projects.reduce((s, p) => s + Number(p.budget) * 0.15, 0);

  const totalRevenue = licenseRevenue + printRevenue;
  const totalPlatformFee = licensePlatformFee + printPlatformFee + projectRevenue;

  // Monthly breakdown (last 12 months)
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - (11 - i));
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleString("default", { month: "short", year: "2-digit" }),
      license: 0,
      print: 0,
      project: 0,
    };
  });

  for (const p of purchases) {
    const key = p.created_at.slice(0, 7);
    const m = months.find((mo) => mo.key === key);
    if (m) m.license += Number(p.amount_paid);
  }
  for (const o of printOrders) {
    const key = o.created_at.slice(0, 7);
    const m = months.find((mo) => mo.key === key);
    if (m) m.print += Number(o.selling_price);
  }
  for (const p of projects) {
    const key = p.created_at.slice(0, 7);
    const m = months.find((mo) => mo.key === key);
    if (m) m.project += Number(p.budget) * 0.15;
  }

  const stats = [
    { label: "Total GMV", value: `$${totalRevenue.toFixed(0)}`, sub: "Gross merchandise value", icon: DollarSign, color: "bg-amber-400/15 text-amber-400" },
    { label: "Platform Earnings", value: `$${totalPlatformFee.toFixed(0)}`, sub: "Fees + commissions", icon: TrendingUp, color: "bg-green-500/15 text-green-400" },
    { label: "License Sales", value: `$${licenseRevenue.toFixed(0)}`, sub: `${purchases.length} transactions`, icon: ShoppingBag, color: "bg-blue-500/15 text-blue-400" },
    { label: "Print Sales", value: `$${printRevenue.toFixed(0)}`, sub: `${printOrders.length} orders`, icon: Printer, color: "bg-purple-500/15 text-purple-400" },
  ];

  return (
    <div className="space-y-8 lg:pt-0 pt-14">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-amber-400" /> Revenue
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Platform financial overview — all time</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-[#111] border border-white/8 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-gray-500 text-xs font-medium uppercase tracking-wider">{s.label}</p>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${s.color}`}>
                <s.icon className="w-4 h-4" />
              </div>
            </div>
            <p className="text-white font-black text-3xl">{s.value}</p>
            <p className="text-gray-600 text-xs">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Chart — client component for interactivity + CSV export */}
      <RevenueClient months={months} />
    </div>
  );
}
