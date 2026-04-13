import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: project } = await supabase
    .from("projects")
    .select("selected_photographer_id, status")
    .eq("id", projectId)
    .single();

  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (project.selected_photographer_id !== user.id) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  if (project.status !== "in_progress") return NextResponse.json({ error: "Project is not in progress." }, { status: 400 });

  await supabase.from("projects").update({ status: "completed" }).eq("id", projectId);

  return NextResponse.json({ success: true });
}
