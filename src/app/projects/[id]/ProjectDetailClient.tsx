"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, MapPin, Calendar, DollarSign, Users, Clock, CheckCircle2,
  AlertCircle, Loader2, ChevronDown, ChevronUp, Send,
} from "lucide-react";
import type {
  ProjectWithClient, ProjectBidWithPhotographer, ProjectBid,
  UserRole, UserStatus,
} from "@/types/database";

function formatBudget(min: number, max: number) {
  return `$${min.toFixed(0)} – $${max.toFixed(0)}`;
}
function daysLeft(deadline: string | null) {
  if (!deadline) return null;
  const diff = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
  return diff > 0 ? diff : 0;
}
const STATUS_COLORS: Record<string, string> = {
  open: "bg-green-500/15 text-green-400",
  in_progress: "bg-blue-500/15 text-blue-400",
  completed: "bg-amber-400/15 text-amber-400",
  cancelled: "bg-red-500/15 text-red-400",
};

export default function ProjectDetailClient({
  project,
  bids,
  myBid,
  currentUserId,
  currentUserRole,
  currentUserStatus,
}: {
  project: ProjectWithClient;
  bids: ProjectBidWithPhotographer[];
  myBid: ProjectBid | null;
  currentUserId: string | null;
  currentUserRole: UserRole | null;
  currentUserStatus: UserStatus | null;
}) {
  const isClient = currentUserId === project.client_id;
  const isPhotographer = currentUserRole === "photographer" && currentUserStatus === "active";
  const canBid = isPhotographer && !isClient && project.status === "open" && !myBid;

  const [bidOpen, setBidOpen] = useState(false);
  const [proposedAmount, setProposedAmount] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [timelineDays, setTimelineDays] = useState("7");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [acceptingBid, setAcceptingBid] = useState<string | null>(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");

  const handleBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null);
    const res = await fetch("/api/projects/bid", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: project.id,
        proposedAmount: parseFloat(proposedAmount),
        coverLetter,
        timelineDays: parseInt(timelineDays),
      }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error); setLoading(false); return; }
    setSuccess(true); setLoading(false); setBidOpen(false);
  };

  const handleAcceptBid = async (bidId: string) => {
    setAcceptingBid(bidId);
    await fetch(`/api/projects/${project.id}/accept-bid`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bidId }),
    });
    setAcceptingBid(null);
    window.location.reload();
  };

  const handleDeliver = async () => {
    await fetch(`/api/projects/${project.id}/deliver`, { method: "POST" });
    window.location.reload();
  };

  const handleDispute = async () => {
    await fetch(`/api/projects/${project.id}/dispute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: disputeReason }),
    });
    window.location.reload();
  };

  const left = daysLeft(project.deadline);

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />
      </div>
      <div className="max-w-5xl mx-auto relative">
        <Link href="/projects" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-200 text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> All projects
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ── Main ── */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#111] border border-white/8 rounded-2xl p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <h1 className="text-2xl font-black text-white leading-snug">{project.title}</h1>
                <span className={`shrink-0 text-xs font-semibold px-3 py-1 rounded-full ${STATUS_COLORS[project.status]}`}>
                  {project.status.replace("_", " ")}
                </span>
              </div>

              <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{project.description}</p>

              {project.deliverables && (
                <div className="mt-5 pt-5 border-t border-white/8">
                  <p className="text-white font-semibold text-sm mb-2">Deliverables</p>
                  <p className="text-gray-400 text-sm leading-relaxed whitespace-pre-wrap">{project.deliverables}</p>
                </div>
              )}

              {project.species_required.length > 0 && (
                <div className="mt-5 pt-5 border-t border-white/8">
                  <p className="text-white font-semibold text-sm mb-2">Species Required</p>
                  <div className="flex flex-wrap gap-2">
                    {project.species_required.map((s) => (
                      <span key={s} className="bg-amber-400/10 text-amber-400/80 text-xs px-2.5 py-1 rounded-full">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── Bids (client view) ── */}
            {isClient && bids.length > 0 && (
              <div className="bg-[#111] border border-white/8 rounded-2xl p-6 space-y-4">
                <h2 className="text-white font-bold text-lg">
                  Bids <span className="text-gray-500 font-normal text-sm">({bids.length})</span>
                </h2>
                {bids.map((bid) => (
                  <div key={bid.id} className="border border-white/8 rounded-xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-amber-400/20 flex items-center justify-center text-amber-400 font-bold text-sm">
                          {bid.photographer.full_name?.charAt(0) ?? "?"}
                        </div>
                        <div>
                          <p className="text-white font-semibold text-sm">{bid.photographer.full_name}</p>
                          <p className="text-gray-500 text-xs">@{bid.photographer.username}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-amber-400 font-black">${bid.proposed_amount.toFixed(2)}</p>
                        <p className="text-gray-500 text-xs">{bid.timeline_days}d timeline</p>
                      </div>
                    </div>
                    <p className="text-gray-300 text-sm leading-relaxed">{bid.cover_letter}</p>
                    {project.status === "open" && bid.status === "pending" && (
                      <button
                        onClick={() => handleAcceptBid(bid.id)}
                        disabled={!!acceptingBid}
                        className="flex items-center gap-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 font-semibold text-sm px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                      >
                        {acceptingBid === bid.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                        Accept this bid
                      </button>
                    )}
                    {bid.status !== "pending" && (
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${bid.status === "accepted" ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"}`}>
                        {bid.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* ── Photographer actions ── */}
            {currentUserId === project.selected_photographer_id && project.status === "in_progress" && (
              <div className="bg-[#111] border border-white/8 rounded-2xl p-6 space-y-3">
                <h2 className="text-white font-bold">Project Actions</h2>
                <p className="text-gray-400 text-sm">Once you have delivered the work, mark it as complete.</p>
                <div className="flex gap-3">
                  <button
                    onClick={handleDeliver}
                    className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-4 py-2 rounded-lg text-sm transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Mark as Delivered
                  </button>
                  <button
                    onClick={() => setDisputeOpen(true)}
                    className="flex items-center gap-2 bg-red-500/15 hover:bg-red-500/25 text-red-400 font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
                  >
                    <AlertCircle className="w-4 h-4" /> Raise Dispute
                  </button>
                </div>
              </div>
            )}

            {/* ── Bid form (photographer) ── */}
            {canBid && (
              <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
                <button
                  onClick={() => setBidOpen(!bidOpen)}
                  className="w-full flex items-center justify-between px-6 py-4 text-white font-bold hover:bg-white/4 transition-colors"
                >
                  <span className="flex items-center gap-2"><Send className="w-4 h-4 text-amber-400" /> Submit Your Bid</span>
                  {bidOpen ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
                </button>
                {bidOpen && (
                  <form onSubmit={handleBidSubmit} className="px-6 pb-6 space-y-4 border-t border-white/8 pt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-gray-400 text-xs mb-1 block">Your Price (USD)</label>
                        <input
                          required type="number" min="1" step="0.01"
                          value={proposedAmount} onChange={(e) => setProposedAmount(e.target.value)}
                          placeholder={`${project.budget_min}–${project.budget_max}`}
                          className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-400/40"
                        />
                      </div>
                      <div>
                        <label className="text-gray-400 text-xs mb-1 block">Timeline (days)</label>
                        <input
                          required type="number" min="1"
                          value={timelineDays} onChange={(e) => setTimelineDays(e.target.value)}
                          className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-400/40"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-gray-400 text-xs mb-1 block">Cover Letter</label>
                      <textarea
                        required rows={4}
                        value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)}
                        placeholder="Tell the client why you're the right photographer for this project…"
                        className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg px-3 py-2 text-white text-sm resize-none focus:outline-none focus:border-amber-400/40"
                      />
                    </div>
                    {error && (
                      <div className="flex items-center gap-2 text-red-400 text-sm">
                        <AlertCircle className="w-4 h-4" /> {error}
                      </div>
                    )}
                    <button
                      type="submit" disabled={loading}
                      className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-bold px-5 py-2.5 rounded-lg text-sm transition-colors"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      Submit Bid
                    </button>
                  </form>
                )}
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2.5 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3">
                <CheckCircle2 className="w-4 h-4 text-green-400" />
                <p className="text-green-400 text-sm">Your bid has been submitted successfully!</p>
              </div>
            )}

            {myBid && !success && (
              <div className="bg-[#111] border border-white/8 rounded-2xl p-5">
                <p className="text-white font-semibold text-sm mb-2">Your Bid</p>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-amber-400 font-bold">${myBid.proposed_amount.toFixed(2)}</span>
                  <span className="text-gray-500">{myBid.timeline_days}d timeline</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${myBid.status === "accepted" ? "bg-green-500/15 text-green-400" : myBid.status === "rejected" ? "bg-red-500/15 text-red-400" : "bg-amber-400/15 text-amber-400"}`}>
                    {myBid.status}
                  </span>
                </div>
              </div>
            )}

            {/* Dispute modal */}
            {disputeOpen && (
              <div className="bg-[#111] border border-red-500/20 rounded-2xl p-6 space-y-4">
                <h3 className="text-red-400 font-bold">Raise a Dispute</h3>
                <textarea
                  rows={3} value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="Describe the issue…"
                  className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg px-3 py-2 text-white text-sm resize-none focus:outline-none"
                />
                <div className="flex gap-3">
                  <button
                    onClick={handleDispute}
                    className="bg-red-500/20 hover:bg-red-500/30 text-red-400 font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
                  >Submit Dispute</button>
                  <button onClick={() => setDisputeOpen(false)} className="text-gray-500 hover:text-gray-300 text-sm">Cancel</button>
                </div>
              </div>
            )}
          </div>

          {/* ── Sidebar ── */}
          <div className="space-y-4">
            <div className="bg-[#111] border border-white/8 rounded-2xl p-5 space-y-3">
              <p className="text-white font-semibold text-sm">Project Details</p>

              <div className="flex items-center gap-2 text-sm">
                <DollarSign className="w-4 h-4 text-green-400 shrink-0" />
                <span className="text-gray-300">Budget: <span className="text-white font-semibold">{formatBudget(project.budget_min, project.budget_max)}</span></span>
              </div>

              {project.location && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-red-400 shrink-0" />
                  <span className="text-gray-300">{project.location}</span>
                </div>
              )}

              {project.deadline && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-purple-400 shrink-0" />
                  <span className={left !== null && left <= 3 ? "text-red-400" : "text-gray-300"}>
                    Deadline: {new Date(project.deadline).toLocaleDateString()}
                    {left !== null && ` (${left}d left)`}
                  </span>
                </div>
              )}

              {project.duration_days && (
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-blue-400 shrink-0" />
                  <span className="text-gray-300">Duration: {project.duration_days} days</span>
                </div>
              )}

              <div className="flex items-center gap-2 text-sm pt-1">
                <Users className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-gray-300">{project.bids_count} bid{project.bids_count !== 1 ? "s" : ""} submitted</span>
              </div>
            </div>

            {/* Client card */}
            <div className="bg-[#111] border border-white/8 rounded-2xl p-5">
              <p className="text-gray-500 text-xs mb-3">Posted by</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-400/20 flex items-center justify-center text-amber-400 font-bold">
                  {project.client.full_name?.charAt(0) ?? "?"}
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{project.client.full_name}</p>
                  <p className="text-gray-500 text-xs">{new Date(project.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            {!currentUserId && (
              <Link href="/login" className="block w-full text-center bg-amber-400 hover:bg-amber-300 text-black font-bold py-2.5 rounded-xl text-sm transition-colors">
                Login to Bid
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
