import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { projectId, bidId } = await request.json();
  if (!projectId || !bidId) return NextResponse.json({ error: "Missing projectId or bidId." }, { status: 400 });

  const { data: project } = await supabase
    .from("projects")
    .select("client_id, title, status")
    .eq("id", projectId)
    .single();

  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (project.client_id !== user.id) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data: bid } = await supabase
    .from("project_bids")
    .select("proposed_amount, photographer_id, status")
    .eq("id", bidId)
    .eq("project_id", projectId)
    .single();

  if (!bid) return NextResponse.json({ error: "Bid not found." }, { status: 404 });
  if (bid.status !== "pending") return NextResponse.json({ error: "Bid is not pending." }, { status: 400 });

  const amountCents = Math.round(bid.proposed_amount * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountCents,
    currency: "usd",
    capture_method: "manual", // escrow: captured only on approval
    metadata: {
      projectId,
      bidId,
      clientId: user.id,
      photographerId: bid.photographer_id,
      amountUsd: bid.proposed_amount.toString(),
    },
  });

  return NextResponse.json({
    clientSecret: paymentIntent.client_secret,
    amount: bid.proposed_amount,
  });
}
