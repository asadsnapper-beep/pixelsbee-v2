import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import type { LicenseType } from "@/types/database";
import { createPrintfulOrder } from "@/lib/printful";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature");

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object as { id: string; metadata: Record<string, string>; amount: number };
    const supabase = await createClient();

    // ── Digital license purchase ──────────────────────────────────────────────
    if (pi.metadata.type !== "print_order") {
      const { photoId, licenseType, buyerId, photographerId, amountUsd } = pi.metadata;

      if (!photoId || !licenseType || !buyerId) {
        return NextResponse.json({ error: "Missing metadata" }, { status: 400 });
      }

      const amount = parseFloat(amountUsd);
      const photographerEarnings = Math.round(amount * 0.85 * 100) / 100;
      const platformFee = Math.round(amount * 0.15 * 100) / 100;

      const { error: purchaseErr } = await supabase.from("purchases").insert({
        buyer_id: buyerId,
        photo_id: photoId,
        license_type: licenseType as LicenseType,
        amount_paid: amount,
        photographer_earnings: photographerEarnings,
        platform_fee: platformFee,
        stripe_payment_intent: pi.id,
      });

      if (purchaseErr && !purchaseErr.message.includes("duplicate")) {
        console.error("Purchase insert error:", purchaseErr);
        return NextResponse.json({ error: purchaseErr.message }, { status: 500 });
      }

      if (licenseType === "exclusive") {
        await supabase.from("photos").update({ is_exclusive_sold: true }).eq("id", photoId);
      }
    }

    // ── Print order ───────────────────────────────────────────────────────────
    if (pi.metadata.type === "print_order") {
      const {
        photoId, photographerId, buyerId, productType, size,
        variantId, sellingPrice, printfulCost, photographerEarnings, platformFee,
        shippingName, shippingAddress1, shippingAddress2,
        shippingCity, shippingState, shippingCountry, shippingZip,
      } = pi.metadata;

      const externalId = `pb-print-${pi.id}`;

      const { error: dbErr } = await supabase.from("print_orders").insert({
        buyer_id: buyerId,
        photo_id: photoId,
        photographer_id: photographerId,
        product_type: productType,
        size,
        printful_variant_id: parseInt(variantId),
        printful_external_id: externalId,
        status: "paid",
        selling_price: parseFloat(sellingPrice),
        printful_cost: parseFloat(printfulCost),
        photographer_earnings: parseFloat(photographerEarnings),
        platform_fee: parseFloat(platformFee),
        shipping_name: shippingName,
        shipping_address_1: shippingAddress1,
        shipping_address_2: shippingAddress2 || null,
        shipping_city: shippingCity,
        shipping_state_code: shippingState || null,
        shipping_country_code: shippingCountry,
        shipping_zip: shippingZip,
        stripe_payment_intent: pi.id,
      });

      if (dbErr && !dbErr.message.includes("duplicate")) {
        console.error("Print order insert error:", dbErr);
        return NextResponse.json({ error: dbErr.message }, { status: 500 });
      }

      // Submit to Printful
      try {
        const { data: photo } = await supabase
          .from("photos")
          .select("original_path")
          .eq("id", photoId)
          .single();

        if (photo) {
          const { data: signedData } = await supabase.storage
            .from("photos-original")
            .createSignedUrl(photo.original_path, 3600);

          if (signedData?.signedUrl) {
            const pfOrder = await createPrintfulOrder({
              externalId,
              recipient: {
                name: shippingName,
                address1: shippingAddress1,
                address2: shippingAddress2 || undefined,
                city: shippingCity,
                state_code: shippingState || undefined,
                country_code: shippingCountry,
                zip: shippingZip,
              },
              items: [{
                variant_id: parseInt(variantId),
                quantity: 1,
                files: [{ url: signedData.signedUrl }],
              }],
            });

            await supabase
              .from("print_orders")
              .update({ printful_order_id: String(pfOrder.id), status: "pending_fulfillment" })
              .eq("printful_external_id", externalId);
          }
        }
      } catch (err) {
        // Don't fail — order is saved, can be retried manually
        console.error("Printful order submission failed:", err);
      }
    }
  }

  return NextResponse.json({ received: true });
}
