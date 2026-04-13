import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { reason } = await request.json();

  const { data: project } = await supabase
    .from("projects")
    .select("client_id, selected_photographer_id, status")
    .eq("id", projectId)
    .single();

  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  const isParty = project.client_id === user.id || project.selected_photographer_id === user.id;
  if (!isParty) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  if (!["in_progress", "completed"].includes(project.status)) {
    return NextResponse.json({ error: "Cannot dispute at this stage." }, { status: 400 });
  }

  // Mark as cancelled (disputed) — admin reviews manually
  await supabase.from("projects").update({ status: "cancelled" }).eq("id", projectId);

  // Log dispute reason in a simple way (could be a disputes table in production)
  console.log(`[DISPUTE] Project ${projectId} disputed by ${user.id}: ${reason}`);

  return NextResponse.json({ success: true });
}
