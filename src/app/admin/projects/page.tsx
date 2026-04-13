"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Briefcase, Search, RefreshCcw, CheckCircle2, RotateCcw } from "lucide-react";

type ProjectFilter = "cancelled" | "in_progress" | "completed" | "refunded";

interface AdminProject {
  id: string;
  title: string;
  description: string | null;
  escrow_amount: number | null;
  status: string;
  created_at: string;
  admin_note: string | null;
  escrow_payment_intent: string | null;
  client: { full_name: string | null } | null;
  selected_photographer: { full_name: string | null } | null;
}

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [filter, setFilter] = useState<ProjectFilter>("cancelled");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [resolveTarget, setResolveTarget] = useState<AdminProject | null>(null);
  const [resolution, setResolution] = useState<"release_to_photographer" | "refund_to_client">("release_to_photographer");
  const [note, setNote] = useState("");
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    let q = supabase
      .from("projects")
      .select("id, title, description, escrow_amount, status, created_at, admin_note, escrow_payment_intent, client:profiles!client_id(full_name), selected_photographer:profiles!selected_photographer_id(full_name)")
      .eq("status", filter)
      .order("created_at", { ascending: false });
    if (search) q = q.ilike("title", `%${search}%`);
    const { data } = await q.limit(50);
    setProjects((data ?? []) as unknown as AdminProject[]);
    setLoading(false);
  }, [filter, search]);

  useEffect(() => { load(); }, [load]);

  async function resolve() {
    if (!resolveTarget) return;
    setProcessing(true);
    await fetch(`/api/admin/projects/${resolveTarget.id}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolution, note: note || undefined }),
    });
    setProcessing(false);
    setResolveTarget(null);
    setNote("");
    load();
  }

  const statusColor: Record<string, string> = {
    cancelled: "bg-red-500/15 text-red-400",
    in_progress: "bg-blue-500/15 text-blue-400",
    completed: "bg-green-500/15 text-green-400",
    refunded: "bg-gray-500/15 text-gray-400",
    open: "bg-amber-400/15 text-amber-400",
  };

  const tabs: { label: string; value: ProjectFilter }[] = [
    { label: "Disputes", value: "cancelled" },
    { label: "In Progress", value: "in_progress" },
    { label: "Completed", value: "completed" },
    { label: "Refunded", value: "refunded" },
  ];

  return (
    <div className="space-y-6 lg:pt-0 pt-14">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <Briefcase className="w-6 h-6 text-amber-400" /> Projects
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Resolve disputes and oversee project payments</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 bg-[#111] border border-white/8 rounded-xl p-1 flex-wrap">
          {tabs.map((t) => (
            <button key={t.value} onClick={() => setFilter(t.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${filter === t.value ? "bg-amber-400/20 text-amber-400" : "text-gray-500 hover:text-white"}`}
            >{t.label}</button>
          ))}
        </div>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects…"
            className="w-full bg-[#111] border border-white/8 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
          />
        </div>
        <button onClick={load} className="text-gray-500 hover:text-white p-2"><RefreshCcw className="w-4 h-4" /></button>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="py-16 text-center text-gray-600 text-sm">Loading…</div>
        ) : projects.length === 0 ? (
          <div className="py-16 text-center text-gray-600 text-sm">No projects found.</div>
        ) : (
          projects.map((project) => (
            <div key={project.id} className="bg-[#111] border border-white/8 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-white font-semibold">{project.title}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${statusColor[project.status] ?? "bg-white/8 text-gray-400"}`}>
                      {project.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-gray-500 text-xs mt-1 line-clamp-2">{project.description}</p>
                  <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500">
                    <span>Escrow: <span className="text-amber-400 font-semibold">${Number(project.escrow_amount ?? 0).toFixed(0)}</span></span>
                    <span>Client: <span className="text-gray-300">{(project.client as { full_name: string | null } | null)?.full_name ?? "—"}</span></span>
                    <span>Photographer: <span className="text-gray-300">{(project.selected_photographer as { full_name: string | null } | null)?.full_name ?? "Unassigned"}</span></span>
                    <span>{new Date(project.created_at).toLocaleDateString()}</span>
                  </div>
                  {project.admin_note && (
                    <p className="text-amber-400/70 text-xs mt-2 italic">Note: {project.admin_note}</p>
                  )}
                </div>
                {project.status === "cancelled" && (
                  <button
                    onClick={() => setResolveTarget(project)}
                    className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400/15 text-amber-400 hover:bg-amber-400/25 text-xs font-semibold transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Resolve modal */}
      {resolveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setResolveTarget(null)}>
          <div className="bg-[#111] border border-white/10 rounded-2xl p-6 w-full max-w-md mx-4 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div>
              <h3 className="text-white font-bold">Resolve Dispute</h3>
              <p className="text-gray-500 text-sm mt-1">{resolveTarget.title} · <span className="text-amber-400">${Number(resolveTarget.escrow_amount ?? 0).toFixed(0)} escrowed</span></p>
            </div>

            <div className="space-y-2">
              <label className="block text-gray-400 text-xs font-medium uppercase tracking-wider">Resolution</label>
              <div className="space-y-2">
                <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${resolution === "release_to_photographer" ? "border-green-500/50 bg-green-500/8" : "border-white/8 hover:border-white/15"}`}>
                  <input type="radio" name="resolution" value="release_to_photographer"
                    checked={resolution === "release_to_photographer"}
                    onChange={() => setResolution("release_to_photographer")}
                    className="accent-green-400"
                  />
                  <div>
                    <p className="text-white text-sm font-semibold">Release to Photographer</p>
                    <p className="text-gray-500 text-xs">Capture the held payment, photographer is paid</p>
                  </div>
                </label>
                <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${resolution === "refund_to_client" ? "border-red-500/50 bg-red-500/8" : "border-white/8 hover:border-white/15"}`}>
                  <input type="radio" name="resolution" value="refund_to_client"
                    checked={resolution === "refund_to_client"}
                    onChange={() => setResolution("refund_to_client")}
                    className="accent-red-400"
                  />
                  <div>
                    <p className="text-white text-sm font-semibold">Refund Client</p>
                    <p className="text-gray-500 text-xs">Cancel the payment intent, client gets their money back</p>
                  </div>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-gray-400 text-xs font-medium uppercase tracking-wider mb-2">Admin Note (optional)</label>
              <textarea value={note} onChange={(e) => setNote(e.target.value)}
                placeholder="Reason for this resolution…" rows={2}
                className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-400/40 resize-none"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <button onClick={() => setResolveTarget(null)} className="px-4 py-2 rounded-xl bg-white/8 text-gray-400 hover:text-white text-sm font-semibold transition-colors">
                Cancel
              </button>
              <button disabled={processing} onClick={resolve}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 ${
                  resolution === "release_to_photographer"
                    ? "bg-green-500/20 text-green-400 hover:bg-green-500/30"
                    : "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                }`}
              >
                {processing ? "Processing…" : resolution === "release_to_photographer" ? <><CheckCircle2 className="w-4 h-4" /> Release Payment</> : <><RotateCcw className="w-4 h-4" /> Issue Refund</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
