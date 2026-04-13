"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Briefcase, MapPin, Calendar, DollarSign, Users, Search, Plus, Tag,
} from "lucide-react";
import type { ProjectWithClient } from "@/types/database";

function formatBudget(min: number, max: number) {
  return `$${min.toFixed(0)}–$${max.toFixed(0)}`;
}

function daysLeft(deadline: string | null) {
  if (!deadline) return null;
  const diff = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
  return diff > 0 ? diff : 0;
}

export default function ProjectsClient({ projects }: { projects: ProjectWithClient[] }) {
  const [search, setSearch] = useState("");
  const [speciesFilter, setSpeciesFilter] = useState("");

  const filtered = projects.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      (p.location ?? "").toLowerCase().includes(q);
    const matchSpecies =
      !speciesFilter ||
      p.species_required.some((s) => s.toLowerCase().includes(speciesFilter.toLowerCase()));
    return matchSearch && matchSpecies;
  });

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      {/* Ambient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-6xl mx-auto relative">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black text-white mb-1">Wildlife Projects</h1>
            <p className="text-gray-500 text-sm">Clients looking for talented wildlife photographers</p>
          </div>
          <Link
            href="/projects/post"
            className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-5 py-2.5 rounded-xl text-sm transition-colors"
          >
            <Plus className="w-4 h-4" /> Post a Project
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects…"
              className="w-full bg-[#111] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
            />
          </div>
          <div className="relative sm:w-56">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              value={speciesFilter}
              onChange={(e) => setSpeciesFilter(e.target.value)}
              placeholder="Filter by species…"
              className="w-full bg-[#111] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-24">
            <Briefcase className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-500">No open projects found.</p>
            <Link href="/projects/post" className="mt-4 inline-flex items-center gap-1.5 text-amber-400 text-sm hover:text-amber-300 transition-colors">
              <Plus className="w-4 h-4" /> Post the first project
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((project) => {
              const left = daysLeft(project.deadline);
              return (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="group bg-[#111] border border-white/8 rounded-2xl p-5 hover:border-amber-400/20 transition-all space-y-4"
                >
                  <div>
                    <h3 className="text-white font-bold text-base leading-snug group-hover:text-amber-400 transition-colors line-clamp-2">
                      {project.title}
                    </h3>
                    <p className="text-gray-500 text-xs mt-1 line-clamp-2">{project.description}</p>
                  </div>

                  {project.species_required.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {project.species_required.slice(0, 4).map((s) => (
                        <span key={s} className="bg-amber-400/10 text-amber-400/80 text-xs px-2 py-0.5 rounded-full">
                          {s}
                        </span>
                      ))}
                      {project.species_required.length > 4 && (
                        <span className="text-gray-600 text-xs px-1">+{project.species_required.length - 4}</span>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/8">
                    <div className="flex items-center gap-1.5 text-gray-400 text-xs">
                      <DollarSign className="w-3.5 h-3.5 text-green-400" />
                      {formatBudget(project.budget_min, project.budget_max)}
                    </div>
                    <div className="flex items-center gap-1.5 text-gray-400 text-xs">
                      <Users className="w-3.5 h-3.5 text-blue-400" />
                      {project.bids_count} bid{project.bids_count !== 1 ? "s" : ""}
                    </div>
                    {project.location && (
                      <div className="flex items-center gap-1.5 text-gray-400 text-xs">
                        <MapPin className="w-3.5 h-3.5 text-red-400" />
                        <span className="truncate">{project.location}</span>
                      </div>
                    )}
                    {left !== null && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <Calendar className="w-3.5 h-3.5 text-purple-400" />
                        <span className={left <= 3 ? "text-red-400" : "text-gray-400"}>
                          {left}d left
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <div className="w-6 h-6 rounded-full bg-amber-400/20 flex items-center justify-center text-amber-400 text-xs font-bold">
                      {project.client.full_name?.charAt(0) ?? "?"}
                    </div>
                    <span className="text-gray-500 text-xs">{project.client.full_name ?? "Anonymous"}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
