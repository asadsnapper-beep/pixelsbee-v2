import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ProjectBid, ProjectWithClient } from "@/types/database";
import PhotographerProjectsDashboard from "./PhotographerProjectsDashboard";

export const metadata = { title: "My Projects — PixelsBee" };

interface BidWithProject extends ProjectBid {
  project: ProjectWithClient;
}

export default async function PhotographerProjectsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "photographer") redirect("/");

  // My bids + their projects
  const { data: bids } = await supabase
    .from("project_bids")
    .select("*, project:projects!project_id(*, client:profiles!client_id(*))")
    .eq("photographer_id", user.id)
    .order("created_at", { ascending: false });

  // Active projects (selected)
  const { data: activeProjects } = await supabase
    .from("projects")
    .select("*, client:profiles!client_id(*)")
    .eq("selected_photographer_id", user.id)
    .in("status", ["in_progress", "completed"]);

  return (
    <PhotographerProjectsDashboard
      bids={(bids ?? []) as BidWithProject[]}
      activeProjects={(activeProjects ?? []) as ProjectWithClient[]}
    />
  );
}
