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
    .select("client_id, status, selected_photographer_id, escrow_amount")
    .eq("id", projectId)
    .single();

  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (project.client_id !== user.id) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  if (project.status !== "completed") return NextResponse.json({ error: "Project is not in completed state." }, { status: 400 });

  // Release escrow: update photographer earnings
  if (project.selected_photographer_id && project.escrow_amount) {
    const photographerEarnings = Math.round(project.escrow_amount * 0.85 * 100) / 100;
    await supabase.from("profiles")
      .update({
        total_earnings: supabase.rpc("increment_earnings" as never, {
          user_id: project.selected_photographer_id,
          amount: photographerEarnings,
        }) as never,
      })
      .eq("id", project.selected_photographer_id);
  }

  await supabase.from("projects").update({ status: "completed" }).eq("id", projectId);

  return NextResponse.json({ success: true });
}
