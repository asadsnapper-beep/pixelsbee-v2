import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ProjectWithClient, ProjectBidWithPhotographer } from "@/types/database";
import ProjectDetailClient from "./ProjectDetailClient";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("*, client:profiles!client_id(*)")
    .eq("id", id)
    .single();

  if (!project) redirect("/projects");

  const { data: { user } } = await supabase.auth.getUser();

  let bids: ProjectBidWithPhotographer[] = [];
  if (user && (user.id === project.client_id || user.id === project.selected_photographer_id)) {
    const { data } = await supabase
      .from("project_bids")
      .select("*, photographer:profiles!photographer_id(*)")
      .eq("project_id", id)
      .order("created_at", { ascending: false });
    bids = (data ?? []) as ProjectBidWithPhotographer[];
  }

  let myBid = null;
  if (user) {
    const { data } = await supabase
      .from("project_bids")
      .select("*")
      .eq("project_id", id)
      .eq("photographer_id", user.id)
      .maybeSingle();
    myBid = data;
  }

  const { data: profile } = user
    ? await supabase.from("profiles").select("role, status").eq("id", user.id).single()
    : { data: null };

  return (
    <ProjectDetailClient
      project={project as ProjectWithClient}
      bids={bids}
      myBid={myBid}
      currentUserId={user?.id ?? null}
      currentUserRole={profile?.role ?? null}
      currentUserStatus={profile?.status ?? null}
    />
  );
}
