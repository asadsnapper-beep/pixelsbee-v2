"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Briefcase, DollarSign, Clock, CheckCircle2, AlertCircle,
  ChevronRight, ArrowLeft, Loader2,
} from "lucide-react";
import type { ProjectBid, ProjectWithClient } from "@/types/database";

interface BidWithProject extends ProjectBid {
  project: ProjectWithClient;
}

const STATUS_COLORS: Record<string, string> = {
  open: "bg-green-500/15 text-green-400",
  in_progress: "bg-blue-500/15 text-blue-400",
  completed: "bg-amber-400/15 text-amber-400",
  cancelled: "bg-red-500/15 text-red-400",
};
const BID_COLORS: Record<string, string> = {
  pending: "bg-amber-400/15 text-amber-400",
  accepted: "bg-green-500/15 text-green-400",
  rejected: "bg-red-500/15 text-red-400",
};

export default function PhotographerProjectsDashboard({
  bids, activeProjects,
}: {
  bids: BidWithProject[];
  activeProjects: ProjectWithClient[];
}) {
  const [tab, setTab] = useState<"active" | "bids">("active");
  const [delivering, setDelivering] = useState<string | null>(null);

  const handleDeliver = async (projectId: string) => {
    setDelivering(projectId);
    await fetch(`/api/projects/${projectId}/deliver`, { method: "POST" });
    setDelivering(null);
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <Link href="/projects" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-200 text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Browse projects
        </Link>

        <h1 className="text-2xl font-black text-white mb-6">My Projects</h1>

        {/* Tabs */}
        <div className="flex gap-1 bg-[#111] border border-white/8 rounded-xl p-1 w-fit mb-6">
          {(["active", "bids"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${tab === t ? "bg-amber-400 text-black" : "text-gray-400 hover:text-white"}`}
            >
              {t === "active" ? `Active (${activeProjects.length})` : `My Bids (${bids.length})`}
            </button>
          ))}
        </div>

        {tab === "active" && (
          <div className="space-y-4">
            {activeProjects.length === 0 ? (
              <div className="text-center py-16">
                <Briefcase className="w-10 h-10 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No active projects yet.</p>
                <Link href="/projects" className="mt-3 inline-block text-amber-400 text-sm hover:text-amber-300 transition-colors">Browse open projects →</Link>
              </div>
            ) : activeProjects.map((project) => (
              <div key={project.id} className="bg-[#111] border border-white/8 rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link href={`/projects/${project.id}`} className="text-white font-bold hover:text-amber-400 transition-colors">
                      {project.title}
                    </Link>
                    <p className="text-gray-500 text-xs mt-0.5">Client: {project.client.full_name}</p>
                  </div>
                  <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[project.status]}`}>
                    {project.status.replace("_", " ")}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-sm">
                  <span className="flex items-center gap-1.5 text-gray-400">
                    <DollarSign className="w-4 h-4 text-green-400" />
                    Escrow: <span className="text-white font-semibold">${project.escrow_amount?.toFixed(2) ?? "—"}</span>
                  </span>
                  <span className="text-gray-600 text-xs">You earn ${project.escrow_amount ? (project.escrow_amount * 0.85).toFixed(2) : "—"} (85%)</span>
                </div>

                {project.status === "in_progress" && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleDeliver(project.id)}
                      disabled={delivering === project.id}
                      className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-bold px-4 py-2 rounded-lg text-sm transition-colors"
                    >
                      {delivering === project.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      Mark Delivered
                    </button>
                    <Link href={`/projects/${project.id}`} className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm transition-colors">
                      View <ChevronRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
                {project.status === "completed" && (
                  <div className="flex items-center gap-2 text-green-400 text-sm">
                    <CheckCircle2 className="w-4 h-4" /> Delivered — awaiting client approval
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "bids" && (
          <div className="space-y-4">
            {bids.length === 0 ? (
              <div className="text-center py-16">
                <AlertCircle className="w-10 h-10 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">You haven't submitted any bids yet.</p>
              </div>
            ) : bids.map((bid) => (
              <div key={bid.id} className="bg-[#111] border border-white/8 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <Link href={`/projects/${bid.project_id}`} className="text-white font-semibold hover:text-amber-400 transition-colors line-clamp-1">
                    {bid.project.title}
                  </Link>
                  <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${BID_COLORS[bid.status]}`}>
                    {bid.status}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-400">
                  <span className="flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5 text-amber-400" />${bid.proposed_amount.toFixed(2)}</span>
                  <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-blue-400" />{bid.timeline_days}d</span>
                  <span className="text-gray-600 text-xs">{new Date(bid.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
