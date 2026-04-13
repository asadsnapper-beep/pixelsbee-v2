"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Plus, X, Loader2, AlertCircle, Briefcase } from "lucide-react";

const SPECIES_SUGGESTIONS = [
  "Bengal Tiger", "Irrawaddy Dolphin", "Gangetic Dolphin", "King Cobra",
  "Gharial", "Fishing Cat", "Clouded Leopard", "Spot-billed Pelican",
  "Greater Adjutant", "Sarus Crane", "Saltwater Crocodile", "Olive Ridley Turtle",
];

export default function PostProjectForm({ userId }: { userId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [deadline, setDeadline] = useState("");
  const [durationDays, setDurationDays] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [speciesRequired, setSpeciesRequired] = useState<string[]>([]);
  const [speciesInput, setSpeciesInput] = useState("");

  const addSpecies = (tag: string) => {
    const t = tag.trim();
    if (t && !speciesRequired.includes(t)) setSpeciesRequired((prev) => [...prev, t]);
    setSpeciesInput("");
  };
  const removeSpecies = (tag: string) => setSpeciesRequired((prev) => prev.filter((s) => s !== tag));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null);

    const supabase = createClient();
    const { data, error: insertErr } = await supabase.from("projects").insert({
      client_id: userId,
      title,
      description,
      location: location || null,
      budget_min: parseFloat(budgetMin),
      budget_max: parseFloat(budgetMax),
      deadline: deadline || null,
      duration_days: durationDays ? parseInt(durationDays) : null,
      deliverables: deliverables || null,
      species_required: speciesRequired,
    }).select("id").single();

    if (insertErr) { setError(insertErr.message); setLoading(false); return; }
    router.push(`/projects/${data.id}`);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/3 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />
      </div>
      <div className="max-w-2xl mx-auto relative">
        <Link href="/projects" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-200 text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to projects
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-amber-400/15 flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Post a Wildlife Project</h1>
            <p className="text-gray-500 text-sm">Find the perfect photographer for your project</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="bg-[#111] border border-white/8 rounded-2xl p-6 space-y-5">
            <p className="text-white font-semibold text-sm border-b border-white/8 pb-3">Project Info</p>

            <div>
              <label className="text-gray-400 text-xs mb-1.5 block">Project Title *</label>
              <input
                required value={title} onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Bengal Tiger portraits in Sundarbans"
                className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
              />
            </div>

            <div>
              <label className="text-gray-400 text-xs mb-1.5 block">Description *</label>
              <textarea
                required rows={5} value={description} onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you need, the style you're looking for, usage context…"
                className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 resize-none focus:outline-none focus:border-amber-400/40"
              />
            </div>

            <div>
              <label className="text-gray-400 text-xs mb-1.5 block">Location</label>
              <input
                value={location} onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Sundarbans, Bangladesh"
                className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
              />
            </div>

            <div>
              <label className="text-gray-400 text-xs mb-1.5 block">Deliverables</label>
              <textarea
                rows={3} value={deliverables} onChange={(e) => setDeliverables(e.target.value)}
                placeholder="e.g. 20 edited RAW files, print-ready TIFFs, behind-the-scenes video…"
                className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 resize-none focus:outline-none focus:border-amber-400/40"
              />
            </div>
          </div>

          <div className="bg-[#111] border border-white/8 rounded-2xl p-6 space-y-5">
            <p className="text-white font-semibold text-sm border-b border-white/8 pb-3">Budget & Timeline</p>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-gray-400 text-xs mb-1.5 block">Min Budget (USD) *</label>
                <input
                  required type="number" min="1" step="1"
                  value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)}
                  placeholder="500"
                  className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
                />
              </div>
              <div>
                <label className="text-gray-400 text-xs mb-1.5 block">Max Budget (USD) *</label>
                <input
                  required type="number" min="1" step="1"
                  value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)}
                  placeholder="2000"
                  className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-gray-400 text-xs mb-1.5 block">Deadline</label>
                <input
                  type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)}
                  className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-amber-400/40"
                />
              </div>
              <div>
                <label className="text-gray-400 text-xs mb-1.5 block">Project Duration (days)</label>
                <input
                  type="number" min="1"
                  value={durationDays} onChange={(e) => setDurationDays(e.target.value)}
                  placeholder="14"
                  className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
                />
              </div>
            </div>
          </div>

          <div className="bg-[#111] border border-white/8 rounded-2xl p-6 space-y-4">
            <p className="text-white font-semibold text-sm border-b border-white/8 pb-3">Species Required</p>
            <div className="flex gap-2">
              <input
                value={speciesInput}
                onChange={(e) => setSpeciesInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addSpecies(speciesInput); }
                }}
                placeholder="Type and press Enter…"
                className="flex-1 bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
              />
              <button type="button" onClick={() => addSpecies(speciesInput)} className="bg-amber-400/15 hover:bg-amber-400/25 text-amber-400 px-3 rounded-xl transition-colors">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SPECIES_SUGGESTIONS.filter((s) => !speciesRequired.includes(s)).slice(0, 8).map((s) => (
                <button type="button" key={s} onClick={() => addSpecies(s)}
                  className="text-xs text-gray-500 hover:text-amber-400 border border-white/8 hover:border-amber-400/20 px-2.5 py-1 rounded-full transition-colors">
                  + {s}
                </button>
              ))}
            </div>
            {speciesRequired.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {speciesRequired.map((s) => (
                  <span key={s} className="flex items-center gap-1.5 bg-amber-400/15 text-amber-400 text-xs px-2.5 py-1 rounded-full">
                    {s}
                    <button type="button" onClick={() => removeSpecies(s)}><X className="w-3 h-3" /></button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <button
            type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-black py-4 rounded-xl text-base transition-colors"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Briefcase className="w-5 h-5" />}
            Post Project
          </button>
        </form>
      </div>
    </div>
  );
}
