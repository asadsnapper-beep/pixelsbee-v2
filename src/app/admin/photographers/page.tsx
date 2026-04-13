"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Users, Search, CheckCircle2, XCircle, Ban, RefreshCcw } from "lucide-react";
import Image from "next/image";

type PhotographerStatus = "all" | "pending" | "active" | "rejected" | "banned";

interface Photographer {
  id: string;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
  status: string;
  location: string | null;
  bio: string | null;
  total_sales: number;
  created_at: string;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:  "bg-amber-400/15 text-amber-400",
    active:   "bg-green-500/15 text-green-400",
    rejected: "bg-red-500/15 text-red-400",
    banned:   "bg-red-900/30 text-red-500",
  };
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${map[status] ?? "bg-white/10 text-gray-400"}`}>
      {status}
    </span>
  );
}

export default function AdminPhotographersPage() {
  const [photographers, setPhotographers] = useState<Photographer[]>([]);
  const [filter, setFilter] = useState<PhotographerStatus>("pending");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionTarget, setActionTarget] = useState<{ id: string; action: string } | null>(null);
  const [reason, setReason] = useState("");
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    let q = supabase
      .from("profiles")
      .select("id, full_name, username, avatar_url, status, location, bio, total_sales, created_at")
      .eq("role", "photographer")
      .order("created_at", { ascending: false });

    if (filter !== "all") q = q.eq("status", filter);
    if (search) q = q.ilike("full_name", `%${search}%`);

    const { data } = await q.limit(100);
    setPhotographers(data ?? []);
    setLoading(false);
  }, [filter, search]);

  useEffect(() => { load(); }, [load]);

  async function doAction(id: string, action: string, reason?: string) {
    setProcessing(true);
    await fetch(`/api/admin/photographers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason }),
    });
    setProcessing(false);
    setActionTarget(null);
    setReason("");
    load();
  }

  const tabs: { label: string; value: PhotographerStatus }[] = [
    { label: "Pending", value: "pending" },
    { label: "Active",  value: "active" },
    { label: "Rejected", value: "rejected" },
    { label: "Banned",  value: "banned" },
    { label: "All",     value: "all" },
  ];

  return (
    <div className="space-y-6 lg:pt-0 pt-14">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <Users className="w-6 h-6 text-amber-400" /> Photographers
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Manage photographer accounts and approvals</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 bg-[#111] border border-white/8 rounded-xl p-1 flex-wrap">
          {tabs.map((t) => (
            <button
              key={t.value}
              onClick={() => setFilter(t.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === t.value ? "bg-amber-400/20 text-amber-400" : "text-gray-500 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name…"
            className="w-full bg-[#111] border border-white/8 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
          />
        </div>
        <button onClick={load} className="text-gray-500 hover:text-white p-2">
          <RefreshCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Table */}
      <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-gray-600 text-sm">Loading…</div>
        ) : photographers.length === 0 ? (
          <div className="py-16 text-center text-gray-600 text-sm">No photographers found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/8 text-gray-500 text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Photographer</th>
                  <th className="text-left px-4 py-3 hidden sm:table-cell">Location</th>
                  <th className="text-left px-4 py-3 hidden md:table-cell">Sales</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3 hidden lg:table-cell">Joined</th>
                  <th className="text-right px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {photographers.map((p) => (
                  <tr key={p.id} className="hover:bg-white/3 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {p.avatar_url ? (
                          <Image src={p.avatar_url} alt="" width={32} height={32} className="w-8 h-8 rounded-full object-cover" />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white font-bold text-xs shrink-0">
                            {p.full_name?.charAt(0) ?? "?"}
                          </div>
                        )}
                        <div>
                          <p className="text-white font-medium text-sm">{p.full_name ?? "—"}</p>
                          <p className="text-gray-600 text-xs">@{p.username ?? "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-gray-400 hidden sm:table-cell">{p.location ?? "—"}</td>
                    <td className="px-4 py-3.5 text-gray-400 hidden md:table-cell">{p.total_sales}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3.5 text-gray-600 text-xs hidden lg:table-cell">{new Date(p.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {p.status === "pending" && (
                          <>
                            <button
                              onClick={() => doAction(p.id, "approve")}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-500/15 text-green-400 hover:bg-green-500/25 text-xs font-semibold transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              onClick={() => setActionTarget({ id: p.id, action: "reject" })}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 text-xs font-semibold transition-colors"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )}
                        {p.status === "active" && (
                          <button
                            onClick={() => setActionTarget({ id: p.id, action: "ban" })}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-900/20 text-red-500 hover:bg-red-900/30 text-xs font-semibold transition-colors"
                          >
                            <Ban className="w-3.5 h-3.5" /> Ban
                          </button>
                        )}
                        {(p.status === "banned" || p.status === "rejected") && (
                          <button
                            onClick={() => doAction(p.id, "unban")}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/8 text-gray-400 hover:bg-white/12 text-xs font-semibold transition-colors"
                          >
                            <RefreshCcw className="w-3.5 h-3.5" /> Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reason modal */}
      {actionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setActionTarget(null)}>
          <div className="bg-[#111] border border-white/10 rounded-2xl p-6 w-full max-w-sm mx-4 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-white font-bold">
              {actionTarget.action === "reject" ? "Reject photographer" : "Ban photographer"}
            </h3>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason (optional)"
              rows={3}
              className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-400/40 resize-none"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setActionTarget(null)}
                className="px-4 py-2 rounded-xl bg-white/8 text-gray-400 hover:text-white text-sm font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={processing}
                onClick={() => doAction(actionTarget.id, actionTarget.action, reason || undefined)}
                className="px-4 py-2 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {processing ? "Processing…" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
