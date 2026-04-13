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

  const body = await request.json() as { type: "license" | "print"; amount?: number };
  const { type, amount } = body;

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" as never });
  const admin = createAdminClient();

  if (type === "license") {
    const { data: purchase } = await admin.from("purchases")
      .select("stripe_payment_intent, amount_paid, refunded")
      .eq("id", id)
      .single() as { data: { stripe_payment_intent: string | null; amount_paid: number; refunded: boolean } | null };

    if (!purchase) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (purchase.refunded) return NextResponse.json({ error: "Already refunded" }, { status: 400 });

    const refundAmount = amount ?? purchase.amount_paid;
    const refund = await stripe.refunds.create({
      payment_intent: purchase.stripe_payment_intent!,
      amount: Math.round(refundAmount * 100),
    });

    await admin.from("purchases").update({
      refunded: true,
      refund_amount: refundAmount,
      stripe_refund_id: refund.id,
    }).eq("id", id);

  } else {
    const { data: order } = await admin.from("print_orders")
      .select("stripe_payment_intent, selling_price, refunded")
      .eq("id", id)
      .single();

    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (order.refunded) return NextResponse.json({ error: "Already refunded" }, { status: 400 });

    const refundAmount = amount ?? order.selling_price;
    const refund = await stripe.refunds.create({
      payment_intent: order.stripe_payment_intent!,
      amount: Math.round(refundAmount * 100),
    });

    await admin.from("print_orders").update({
      refunded: true,
      refund_amount: refundAmount,
      stripe_refund_id: refund.id,
      status: "cancelled",
    }).eq("id", id);
  }

  return NextResponse.json({ success: true });
}
