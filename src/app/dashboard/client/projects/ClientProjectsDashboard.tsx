"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Briefcase, Plus, DollarSign, Users, CheckCircle2, AlertCircle,
  ChevronDown, ChevronUp, Loader2, ArrowLeft,
} from "lucide-react";
import type { ProjectWithClient, ProjectBidWithPhotographer } from "@/types/database";

interface ProjectWithBids extends ProjectWithClient {
  bids: ProjectBidWithPhotographer[];
}

const STATUS_COLORS: Record<string, string> = {
  open: "bg-green-500/15 text-green-400",
  in_progress: "bg-blue-500/15 text-blue-400",
  completed: "bg-amber-400/15 text-amber-400",
  cancelled: "bg-red-500/15 text-red-400",
};

export default function ClientProjectsDashboard({
  projects, userId,
}: {
  projects: ProjectWithBids[];
  userId: string;
}) {
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [approving, setApproving] = useState<string | null>(null);
  const [disputing, setDisputing] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState("");

  const handleAcceptBid = async (projectId: string, bidId: string) => {
    setAccepting(bidId);
    await fetch(`/api/projects/${projectId}/accept-bid`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bidId }),
    });
    setAccepting(null);
    window.location.reload();
  };

  const handleApprove = async (projectId: string) => {
    setApproving(projectId);
    await fetch(`/api/projects/${projectId}/approve`, { method: "POST" });
    setApproving(null);
    window.location.reload();
  };

  const handleDispute = async (projectId: string) => {
    await fetch(`/api/projects/${projectId}/dispute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: disputeReason }),
    });
    setDisputing(null);
    setDisputeReason("");
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <Link href="/projects" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-200 text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Browse projects
        </Link>

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-black text-white">My Projects</h1>
          <Link href="/projects/post" className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-4 py-2 rounded-xl text-sm transition-colors">
            <Plus className="w-4 h-4" /> New Project
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="text-center py-24">
            <Briefcase className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">You haven't posted any projects yet.</p>
            <Link href="/projects/post" className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-5 py-2.5 rounded-xl text-sm transition-colors">
              <Plus className="w-4 h-4" /> Post your first project
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {projects.map((project) => {
              const isExpanded = expandedProject === project.id;
              const pendingBids = project.bids.filter((b) => b.status === "pending");

              return (
                <div key={project.id} className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div>
                        <Link href={`/projects/${project.id}`} className="text-white font-bold hover:text-amber-400 transition-colors">
                          {project.title}
                        </Link>
                        <p className="text-gray-600 text-xs mt-0.5">{new Date(project.created_at).toLocaleDateString()}</p>
                      </div>
                      <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[project.status]}`}>
                        {project.status.replace("_", " ")}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <span className="flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-green-400" />
                        ${project.budget_min}–${project.budget_max}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-blue-400" />
                        {project.bids_count} bids
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3 mt-3">
                      {project.status === "open" && pendingBids.length > 0 && (
                        <button
                          onClick={() => setExpandedProject(isExpanded ? null : project.id)}
                          className="flex items-center gap-1.5 text-amber-400 text-xs hover:text-amber-300 transition-colors"
                        >
                          Review {pendingBids.length} bid{pendingBids.length !== 1 ? "s" : ""}
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      )}
                      {project.status === "completed" && (
                        <>
                          <button
                            onClick={() => handleApprove(project.id)}
                            disabled={approving === project.id}
                            className="flex items-center gap-1.5 bg-green-500/20 hover:bg-green-500/30 text-green-400 font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                          >
                            {approving === project.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            Approve & Release Payment
                          </button>
                          <button
                            onClick={() => setDisputing(project.id)}
                            className="flex items-center gap-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <AlertCircle className="w-3.5 h-3.5" /> Dispute
                          </button>
                        </>
                      )}
                    </div>

                    {/* Dispute form */}
                    {disputing === project.id && (
                      <div className="mt-3 bg-[#0a0a0a] border border-red-500/20 rounded-xl p-4 space-y-3">
                        <textarea
                          rows={2} value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)}
                          placeholder="Describe the issue…"
                          className="w-full bg-transparent border border-white/10 rounded-lg px-3 py-2 text-white text-sm resize-none focus:outline-none"
                        />
                        <div className="flex gap-3">
                          <button onClick={() => handleDispute(project.id)} className="bg-red-500/20 text-red-400 font-semibold text-xs px-3 py-1.5 rounded-lg hover:bg-red-500/30 transition-colors">
                            Submit Dispute
                          </button>
                          <button onClick={() => setDisputing(null)} className="text-gray-500 text-xs hover:text-gray-300 transition-colors">Cancel</button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Expanded bids */}
                  {isExpanded && (
                    <div className="border-t border-white/8 p-5 space-y-3">
                      <p className="text-white font-semibold text-sm">Pending Bids</p>
                      {pendingBids.map((bid) => (
                        <div key={bid.id} className="bg-[#0a0a0a] border border-white/8 rounded-xl p-4 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-amber-400/20 flex items-center justify-center text-amber-400 font-bold text-sm shrink-0">
                                {bid.photographer.full_name?.charAt(0) ?? "?"}
                              </div>
                              <div>
                                <p className="text-white font-semibold text-sm">{bid.photographer.full_name}</p>
                                <p className="text-gray-500 text-xs">{bid.timeline_days}d timeline</p>
                              </div>
                            </div>
                            <p className="text-amber-400 font-black">${bid.proposed_amount.toFixed(2)}</p>
                          </div>
                          <p className="text-gray-300 text-sm leading-relaxed line-clamp-3">{bid.cover_letter}</p>
                          <button
                            onClick={() => handleAcceptBid(project.id, bid.id)}
                            disabled={!!accepting}
                            className="flex items-center gap-1.5 bg-green-500/20 hover:bg-green-500/30 text-green-400 font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                          >
                            {accepting === bid.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            Accept this bid
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
