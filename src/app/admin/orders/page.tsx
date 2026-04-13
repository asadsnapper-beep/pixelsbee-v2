"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { ShoppingBag, Search, RefreshCcw, RotateCcw } from "lucide-react";

type OrderType = "all" | "license" | "print";

interface LicenseOrder {
  id: string;
  created_at: string;
  amount_paid: number;
  license_type: string;
  refunded: boolean;
  stripe_payment_intent: string | null;
  photo: { title: string } | null;
  buyer: { full_name: string | null } | null;
  _type: "license";
}

interface PrintOrder {
  id: string;
  created_at: string;
  selling_price: number;
  product_type: string;
  status: string;
  refunded: boolean;
  stripe_payment_intent: string | null;
  tracking_url: string | null;
  photo: { title: string } | null;
  buyer: { full_name: string | null } | null;
  _type: "print";
}

type AnyOrder = LicenseOrder | PrintOrder;

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AnyOrder[]>([]);
  const [type, setType] = useState<OrderType>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refundTarget, setRefundTarget] = useState<{ id: string; type: "license" | "print"; max: number } | null>(null);
  const [refundAmt, setRefundAmt] = useState("");
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();

    const [licRes, printRes] = await Promise.all([
      (type === "all" || type === "license")
        ? supabase.from("purchases")
            .select("id, created_at, amount_paid, license_type, refunded, stripe_payment_intent, photo:photos(title), buyer:profiles!buyer_id(full_name)")
            .order("created_at", { ascending: false }).limit(100)
        : Promise.resolve({ data: [] }),
      (type === "all" || type === "print")
        ? supabase.from("print_orders")
            .select("id, created_at, selling_price, product_type, status, refunded, stripe_payment_intent, tracking_url, photo:photos(title), buyer:profiles!buyer_id(full_name)")
            .order("created_at", { ascending: false }).limit(100)
        : Promise.resolve({ data: [] }),
    ]);

    const combined: AnyOrder[] = [
      ...((licRes.data ?? []) as unknown as LicenseOrder[]).map((o) => ({ ...o, _type: "license" as const })),
      ...((printRes.data ?? []) as unknown as PrintOrder[]).map((o) => ({ ...o, _type: "print" as const })),
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const searchLower = search.toLowerCase();
    setOrders(search ? combined.filter((o) => {
      const title = o.photo ? (o.photo as { title: string }).title?.toLowerCase() : "";
      const buyer = o.buyer ? (o.buyer as { full_name: string | null }).full_name?.toLowerCase() : "";
      return title?.includes(searchLower) || buyer?.includes(searchLower);
    }) : combined);

    setLoading(false);
  }, [type, search]);

  useEffect(() => { load(); }, [load]);

  async function doRefund() {
    if (!refundTarget) return;
    setProcessing(true);
    await fetch(`/api/admin/orders/${refundTarget.id}/refund`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: refundTarget.type,
        amount: refundAmt ? parseFloat(refundAmt) : undefined,
      }),
    });
    setProcessing(false);
    setRefundTarget(null);
    setRefundAmt("");
    load();
  }

  return (
    <div className="space-y-6 lg:pt-0 pt-14">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <ShoppingBag className="w-6 h-6 text-amber-400" /> Orders
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">All license purchases and print orders</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 bg-[#111] border border-white/8 rounded-xl p-1">
          {(["all", "license", "print"] as OrderType[]).map((t) => (
            <button key={t} onClick={() => setType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors capitalize ${type === t ? "bg-amber-400/20 text-amber-400" : "text-gray-500 hover:text-white"}`}
            >{t}</button>
          ))}
        </div>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search photo or buyer…"
            className="w-full bg-[#111] border border-white/8 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
          />
        </div>
        <button onClick={load} className="text-gray-500 hover:text-white p-2"><RefreshCcw className="w-4 h-4" /></button>
      </div>

      <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-gray-600 text-sm">Loading…</div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center text-gray-600 text-sm">No orders found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/8 text-gray-500 text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Order</th>
                  <th className="text-left px-4 py-3 hidden sm:table-cell">Buyer</th>
                  <th className="text-left px-4 py-3">Amount</th>
                  <th className="text-left px-4 py-3 hidden md:table-cell">Type</th>
                  <th className="text-left px-4 py-3 hidden lg:table-cell">Date</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-right px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {orders.map((order) => {
                  const amount = order._type === "license"
                    ? (order as LicenseOrder).amount_paid
                    : (order as PrintOrder).selling_price;
                  const subtype = order._type === "license"
                    ? (order as LicenseOrder).license_type
                    : (order as PrintOrder).product_type;
                  const printStatus = order._type === "print" ? (order as PrintOrder).status : null;

                  return (
                    <tr key={order.id} className="hover:bg-white/3 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="text-white text-sm font-medium truncate max-w-[160px]">
                          {(order.photo as { title: string } | null)?.title ?? "Unknown"}
                        </p>
                        <p className="text-gray-600 text-xs">{order.id.slice(0, 8)}…</p>
                      </td>
                      <td className="px-4 py-3.5 text-gray-400 hidden sm:table-cell">
                        {(order.buyer as { full_name: string | null } | null)?.full_name ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 text-amber-400 font-semibold">${Number(amount).toFixed(2)}</td>
                      <td className="px-4 py-3.5 hidden md:table-cell">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          order._type === "license" ? "bg-green-500/15 text-green-400" : "bg-purple-500/15 text-purple-400"
                        }`}>
                          {order._type === "license" ? `License · ${subtype}` : `Print · ${subtype}`}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-gray-600 text-xs hidden lg:table-cell">
                        {new Date(order.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5">
                        {order.refunded ? (
                          <span className="text-xs bg-red-500/15 text-red-400 px-2 py-0.5 rounded-full font-semibold">Refunded</span>
                        ) : printStatus ? (
                          <span className="text-xs bg-white/8 text-gray-400 px-2 py-0.5 rounded-full">{printStatus}</span>
                        ) : (
                          <span className="text-xs bg-green-500/15 text-green-400 px-2 py-0.5 rounded-full font-semibold">Paid</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {!order.refunded && (
                          <button
                            onClick={() => setRefundTarget({ id: order.id, type: order._type, max: Number(amount) })}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-semibold transition-colors ml-auto"
                          >
                            <RotateCcw className="w-3 h-3" /> Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Refund modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setRefundTarget(null)}>
          <div className="bg-[#111] border border-white/10 rounded-2xl p-6 w-full max-w-sm mx-4 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-white font-bold">Issue Refund</h3>
            <p className="text-gray-400 text-sm">Max refundable: <span className="text-white font-semibold">${refundTarget.max.toFixed(2)}</span></p>
            <input
              type="number"
              value={refundAmt}
              onChange={(e) => setRefundAmt(e.target.value)}
              placeholder={`Amount (leave blank for full refund)`}
              min="0"
              max={refundTarget.max}
              step="0.01"
              className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setRefundTarget(null)} className="px-4 py-2 rounded-xl bg-white/8 text-gray-400 hover:text-white text-sm font-semibold transition-colors">
                Cancel
              </button>
              <button disabled={processing} onClick={doRefund}
                className="px-4 py-2 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {processing ? "Processing…" : "Issue Refund"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
