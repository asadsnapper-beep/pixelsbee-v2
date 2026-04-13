import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "photographer" || profile?.status !== "active") {
    return NextResponse.json({ error: "Only active photographers can bid." }, { status: 403 });
  }

  const body = await request.json();
  const { projectId, proposedAmount, coverLetter, portfolioSamples, timelineDays } = body;

  if (!projectId || !proposedAmount || !coverLetter) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  // Verify project is open and photographer isn't the client
  const { data: project } = await supabase
    .from("projects")
    .select("status, client_id")
    .eq("id", projectId)
    .single();

  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (project.status !== "open") return NextResponse.json({ error: "Project is no longer open." }, { status: 400 });
  if (project.client_id === user.id) return NextResponse.json({ error: "Cannot bid on your own project." }, { status: 400 });

  const { data: bid, error } = await supabase.from("project_bids").insert({
    project_id: projectId,
    photographer_id: user.id,
    proposed_amount: proposedAmount,
    cover_letter: coverLetter,
    portfolio_samples: portfolioSamples ?? [],
    timeline_days: timelineDays ?? 7,
  }).select().single();

  if (error) {
    if (error.message.includes("unique")) {
      return NextResponse.json({ error: "You have already submitted a bid for this project." }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ bid });
}
