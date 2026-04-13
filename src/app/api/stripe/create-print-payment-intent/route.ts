import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { PRINT_PRODUCTS, calculatePrintPricing, getVariantId } from "@/lib/printful";
import type { PrintProductKey } from "@/lib/printful";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { photoId, productType, size, markup, shipping } = body as {
    photoId: string;
    productType: PrintProductKey;
    size: string;
    markup: number;
    shipping: {
      name: string; address1: string; address2?: string;
      city: string; state?: string; country: string; zip: string;
    };
  };

  if (!photoId || !productType || !size || markup === undefined || !shipping) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  if (!(productType in PRINT_PRODUCTS)) {
    return NextResponse.json({ error: "Invalid product type." }, { status: 400 });
  }

  // Verify photo exists and print is enabled
  const { data: photo } = await supabase
    .from("photos")
    .select("id, photographer_id, print_enabled, print_products, title")
    .eq("id", photoId)
    .eq("status", "approved")
    .single();

  if (!photo?.print_enabled) {
    return NextResponse.json({ error: "Print not available for this photo." }, { status: 400 });
  }

  const storedMarkup = (photo.print_products as Record<string, number>)[productType];
  if (storedMarkup === undefined) {
    return NextResponse.json({ error: "Product not offered for this photo." }, { status: 400 });
  }

  const pricing = calculatePrintPricing(productType, storedMarkup);
  const variantId = getVariantId(productType, size);
  const amountCents = Math.round(pricing.sellingPrice * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountCents,
    currency: "usd",
    metadata: {
      type: "print_order",
      photoId,
      photographerId: photo.photographer_id,
      buyerId: user.id,
      productType,
      size,
      variantId: String(variantId),
      sellingPrice: String(pricing.sellingPrice),
      printfulCost: String(pricing.baseCost),
      photographerEarnings: String(pricing.photographerEarnings),
      platformFee: String(pricing.platformFee),
      shippingName: shipping.name,
      shippingAddress1: shipping.address1,
      shippingAddress2: shipping.address2 ?? "",
      shippingCity: shipping.city,
      shippingState: shipping.state ?? "",
      shippingCountry: shipping.country,
      shippingZip: shipping.zip,
    },
  });

  return NextResponse.json({
    clientSecret: paymentIntent.client_secret,
    amount: pricing.sellingPrice,
  });
}
