import { createClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
import { NextResponse } from "next/server";
import type { LicenseType } from "@/types/database";

export async function POST(request: Request) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { photoId, licenseType } = body as { photoId: string; licenseType: LicenseType };

  if (!photoId || !licenseType) {
    return NextResponse.json({ error: "photoId and licenseType required" }, { status: 400 });
  }

  // Fetch photo + validate license is available
  const { data: photo } = await supabase
    .from("photos")
    .select("*, photographer:profiles!photographer_id(full_name, username)")
    .eq("id", photoId)
    .eq("status", "approved")
    .single();

  if (!photo) return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  if (photo.is_exclusive_sold) return NextResponse.json({ error: "Photo exclusively sold" }, { status: 409 });

  // Get price for selected license
  const priceMap: Record<LicenseType, number | null> = {
    personal:   photo.license_personal  ? photo.price_personal  : null,
    editorial:  photo.license_editorial ? photo.price_editorial : null,
    commercial: photo.license_commercial ? photo.price_commercial : null,
    exclusive:  photo.license_exclusive  ? photo.price_exclusive  : null,
  };
  const price = priceMap[licenseType];
  if (!price) return NextResponse.json({ error: "License not available" }, { status: 400 });

  // Check not already purchased
  const { data: existing } = await supabase
    .from("purchases")
    .select("id")
    .eq("buyer_id", user.id)
    .eq("photo_id", photoId)
    .eq("license_type", licenseType)
    .maybeSingle();

  if (existing) return NextResponse.json({ error: "Already purchased" }, { status: 409 });

  // Fetch buyer profile for email
  const { data: buyer } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  const amountCents = Math.round(price * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountCents,
    currency: "usd",
    metadata: {
      photoId,
      licenseType,
      buyerId: user.id,
      photographerId: photo.photographer_id,
      amountUsd: String(price),
    },
    description: `PixelsBee — ${photo.title} (${licenseType} license)`,
    receipt_email: user.email,
  });

  return NextResponse.json({
    clientSecret: paymentIntent.client_secret,
    amount: price,
    photoTitle: photo.title,
    buyerName: buyer?.full_name,
  });
}
