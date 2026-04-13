"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft, Printer, TrendingUp, DollarSign,
  Package, Truck, CheckCircle2, XCircle, Clock,
  ExternalLink,
} from "lucide-react";
import { PRINT_PRODUCTS } from "@/lib/printful";
import type { PrintProductKey } from "@/lib/printful";
import type { PrintOrder, PrintOrderStatus } from "@/types/database";

interface PrintOrderWithPhoto extends PrintOrder {
  photo: { id: string; title: string; preview_path: string } | null;
}

const STATUS_CONFIG: Record<PrintOrderStatus, { label: string; color: string; icon: React.ElementType }> = {
  pending_payment:    { label: "Pending Payment",    color: "bg-gray-500/15 text-gray-400",   icon: Clock },
  paid:               { label: "Paid",               color: "bg-blue-500/15 text-blue-400",   icon: DollarSign },
  pending_fulfillment:{ label: "Queued",             color: "bg-amber-400/15 text-amber-400", icon: Clock },
  printing:           { label: "Printing",           color: "bg-purple-500/15 text-purple-400",icon: Printer },
  shipped:            { label: "Shipped",            color: "bg-teal-500/15 text-teal-400",   icon: Truck },
  delivered:          { label: "Delivered",          color: "bg-green-500/15 text-green-400", icon: CheckCircle2 },
  cancelled:          { label: "Cancelled",          color: "bg-red-500/15 text-red-400",     icon: XCircle },
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export default function PrintSalesDashboard({ orders }: { orders: PrintOrderWithPhoto[] }) {
  const [filter, setFilter] = useState<PrintOrderStatus | "all">("all");

  const completedOrders = orders.filter((o) => o.status !== "pending_payment" && o.status !== "cancelled");

  const totalRevenue = completedOrders.reduce((s, o) => s + Number(o.photographer_earnings), 0);
  const totalOrders  = completedOrders.length;

  // Per-product stats
  const productStats = (Object.keys(PRINT_PRODUCTS) as PrintProductKey[]).map((key) => {
    const productOrders = completedOrders.filter((o) => o.product_type === key);
    return {
      key,
      label: PRINT_PRODUCTS[key].label,
      icon: PRINT_PRODUCTS[key].icon,
      count: productOrders.length,
      earnings: productOrders.reduce((s, o) => s + Number(o.photographer_earnings), 0),
    };
  }).filter((p) => p.count > 0);

  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-amber-500/4 rounded-full blur-3xl" />
      </div>
      <div className="max-w-5xl mx-auto relative">
        <Link href="/dashboard/photographer/projects" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-200 text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-amber-400/15 flex items-center justify-center">
            <Printer className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Print Sales</h1>
            <p className="text-gray-500 text-sm">Orders for your photo prints via Printful</p>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#111] border border-white/8 rounded-2xl p-4">
            <p className="text-gray-500 text-xs mb-1">Total Earnings</p>
            <p className="text-amber-400 font-black text-2xl">${totalRevenue.toFixed(2)}</p>
          </div>
          <div className="bg-[#111] border border-white/8 rounded-2xl p-4">
            <p className="text-gray-500 text-xs mb-1">Print Orders</p>
            <p className="text-white font-black text-2xl">{totalOrders}</p>
          </div>
          <div className="bg-[#111] border border-white/8 rounded-2xl p-4">
            <p className="text-gray-500 text-xs mb-1">In Production</p>
            <p className="text-purple-400 font-black text-2xl">
              {orders.filter((o) => o.status === "printing" || o.status === "pending_fulfillment").length}
            </p>
          </div>
          <div className="bg-[#111] border border-white/8 rounded-2xl p-4">
            <p className="text-gray-500 text-xs mb-1">Shipped</p>
            <p className="text-teal-400 font-black text-2xl">
              {orders.filter((o) => o.status === "shipped" || o.status === "delivered").length}
            </p>
          </div>
        </div>

        {/* Per-product breakdown */}
        {productStats.length > 0 && (
          <div className="bg-[#111] border border-white/8 rounded-2xl p-5 mb-6">
            <p className="text-white font-bold text-sm flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-amber-400" /> Earnings by Product
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {productStats.map(({ key, label, icon, count, earnings }) => (
                <div key={key} className="bg-[#0a0a0a] border border-white/8 rounded-xl p-3 text-center">
                  <span className="text-2xl">{icon}</span>
                  <p className="text-white font-semibold text-xs mt-1">{label}</p>
                  <p className="text-amber-400 font-bold text-sm">${earnings.toFixed(2)}</p>
                  <p className="text-gray-600 text-xs">{count} order{count !== 1 ? "s" : ""}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none mb-5">
          {(["all", "pending_fulfillment", "printing", "shipped", "delivered", "cancelled"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
                filter === s
                  ? "bg-amber-400 text-black"
                  : "bg-white/6 text-gray-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              {s === "all" ? "All" : STATUS_CONFIG[s].label}
              {s !== "all" && (
                <span className="ml-1.5 opacity-70">
                  ({orders.filter((o) => o.status === s).length})
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Orders list */}
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <Printer className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-500 text-sm">No print orders yet.</p>
            <p className="text-gray-600 text-xs mt-1">Enable print-on-demand when uploading photos to start selling prints.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((order) => {
              const statusCfg = STATUS_CONFIG[order.status];
              const StatusIcon = statusCfg.icon;
              const productInfo = order.product_type in PRINT_PRODUCTS
                ? PRINT_PRODUCTS[order.product_type as PrintProductKey]
                : null;

              return (
                <div key={order.id} className="bg-[#111] border border-white/8 rounded-2xl p-5">
                  <div className="flex items-start gap-4">
                    {/* Photo thumb */}
                    {order.photo && (
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[#0d0d0d]">
                        <Image
                          src={`${SUPABASE_URL}/storage/v1/object/public/photos-preview/${order.photo.preview_path}`}
                          alt={order.photo.title}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <p className="text-white font-semibold text-sm">
                            {productInfo ? `${productInfo.icon} ${productInfo.label}` : order.product_type} — {order.size}
                          </p>
                          <p className="text-gray-500 text-xs mt-0.5">
                            {order.photo?.title ?? "Unknown photo"} · {new Date(order.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <span className={`shrink-0 flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${statusCfg.color}`}>
                          <StatusIcon className="w-3.5 h-3.5" />
                          {statusCfg.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <span className="text-gray-500">
                          Sale: <span className="text-white font-semibold">${Number(order.selling_price).toFixed(2)}</span>
                        </span>
                        <span className="text-gray-500">
                          Your cut: <span className="text-green-400 font-semibold">${Number(order.photographer_earnings).toFixed(2)}</span>
                        </span>
                        <span className="text-gray-600">
                          Ship to: {order.shipping_city}, {order.shipping_country_code}
                        </span>
                      </div>

                      {order.tracking_url && (
                        <a
                          href={order.tracking_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-teal-400 hover:text-teal-300 text-xs mt-2 transition-colors"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          Track: {order.tracking_number}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
