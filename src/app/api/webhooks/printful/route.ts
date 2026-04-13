import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import type { PrintfulWebhookPayload } from "@/lib/printful";

// Printful sends POST with JSON body (no HMAC signature in v1 webhooks)
export const dynamic = "force-dynamic";

const STATUS_MAP: Record<string, string> = {
  draft:      "pending_fulfillment",
  pending:    "pending_fulfillment",
  inprocess:  "printing",
  onhold:     "printing",
  partial:    "printing",
  fulfilled:  "shipped",
  returned:   "cancelled",
  canceled:   "cancelled",
};

export async function POST(request: Request) {
  let payload: PrintfulWebhookPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const supabase = await createClient();

  if (payload.type === "package_shipped") {
    const order = payload.data?.order;
    if (!order?.external_id) {
      return NextResponse.json({ error: "Missing external_id" }, { status: 400 });
    }

    const shipment = order.shipments?.[0];
    const trackingNumber = shipment?.tracking_number ?? null;
    const trackingUrl = shipment?.tracking_url ?? null;

    await supabase
      .from("print_orders")
      .update({
        status: "shipped",
        tracking_number: trackingNumber,
        tracking_url: trackingUrl,
        printful_order_id: String(order.id),
      })
      .eq("printful_external_id", order.external_id);
  }

  if (payload.type === "order_failed" || payload.type === "order_canceled") {
    const order = payload.data?.order;
    if (!order?.external_id) {
      return NextResponse.json({ error: "Missing external_id" }, { status: 400 });
    }
    await supabase
      .from("print_orders")
      .update({ status: "cancelled" })
      .eq("printful_external_id", order.external_id);
  }

  return NextResponse.json({ received: true });
}
