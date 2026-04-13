import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import Stripe from "stripe";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return null;
  return user;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const admin_user = await requireAdmin();
  if (!admin_user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json() as {
    resolution: "release_to_photographer" | "refund_to_client";
    note?: string;
  };
  const { resolution, note } = body;

  const adminDb = createAdminClient();
  const { data: project } = await adminDb.from("projects")
    .select("id, escrow_payment_intent, escrow_amount, client_id, selected_photographer_id")
    .eq("id", id)
    .single();

  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (resolution === "release_to_photographer") {
    // Capture the held PaymentIntent (escrow release)
    if (project.escrow_payment_intent) {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" as never });
      try {
        await stripe.paymentIntents.capture(project.escrow_payment_intent);
      } catch {
        // PI may already be captured or cancelled; proceed with DB update
      }
    }
    await adminDb.from("projects").update({
      status: "completed",
      admin_note: note ?? null,
    }).eq("id", id);

  } else {
    // Refund the client
    if (project.escrow_payment_intent) {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" as never });
      try {
        await stripe.paymentIntents.cancel(project.escrow_payment_intent);
      } catch {
        try {
          await stripe.refunds.create({ payment_intent: project.escrow_payment_intent });
        } catch { /* already cancelled or zero */ }
      }
    }
    await adminDb.from("projects").update({
      status: "refunded",
      admin_note: note ?? null,
    }).eq("id", id);
  }

  return NextResponse.json({ success: true, resolution });
}
