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

  const { bidId } = await request.json();
  if (!bidId) return NextResponse.json({ error: "Missing bidId." }, { status: 400 });

  // Verify project belongs to this client
  const { data: project } = await supabase
    .from("projects")
    .select("client_id, status")
    .eq("id", projectId)
    .single();

  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (project.client_id !== user.id) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  if (project.status !== "open") return NextResponse.json({ error: "Project is not open." }, { status: 400 });

  const { data: bid } = await supabase
    .from("project_bids")
    .select("photographer_id, proposed_amount")
    .eq("id", bidId)
    .eq("project_id", projectId)
    .single();

  if (!bid) return NextResponse.json({ error: "Bid not found." }, { status: 404 });

  // Accept bid, reject all others, update project status
  await supabase.from("project_bids").update({ status: "rejected" })
    .eq("project_id", projectId).neq("id", bidId);

  await supabase.from("project_bids").update({ status: "accepted" }).eq("id", bidId);

  await supabase.from("projects").update({
    status: "in_progress",
    selected_photographer_id: bid.photographer_id,
    escrow_amount: bid.proposed_amount,
  }).eq("id", projectId);

  return NextResponse.json({ success: true });
}
