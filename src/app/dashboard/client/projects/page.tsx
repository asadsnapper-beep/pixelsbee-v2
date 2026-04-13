import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ProjectWithClient, ProjectBidWithPhotographer } from "@/types/database";
import ClientProjectsDashboard from "./ClientProjectsDashboard";

export const metadata = { title: "My Projects — PixelsBee" };

interface ProjectWithBids extends ProjectWithClient {
  bids: ProjectBidWithPhotographer[];
}

export default async function ClientProjectsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: projects } = await supabase
    .from("projects")
    .select("*, client:profiles!client_id(*), bids:project_bids(*, photographer:profiles!photographer_id(*))")
    .eq("client_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <ClientProjectsDashboard
      projects={(projects ?? []) as ProjectWithBids[]}
      userId={user.id}
    />
  );
}
