import { createClient } from "@/lib/supabase/server";
import type { ProjectWithClient } from "@/types/database";
import ProjectsClient from "./ProjectsClient";

export const metadata = { title: "Wildlife Projects — PixelsBee" };

export default async function ProjectsPage() {
  const supabase = await createClient();

  const { data: projects } = await supabase
    .from("projects")
    .select("*, client:profiles!client_id(*)")
    .eq("status", "open")
    .order("created_at", { ascending: false });

  return <ProjectsClient projects={(projects ?? []) as ProjectWithClient[]} />;
}
