import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ photoId: string }> }
) {
  const { photoId } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: photo } = await supabase
    .from("photos")
    .select("original_path, photographer_id, title")
    .eq("id", photoId)
    .eq("status", "approved")
    .single();

  if (!photo) return NextResponse.json({ error: "Photo not found" }, { status: 404 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isOwner = photo.photographer_id === user.id;
  const isAdmin = profile?.role === "admin";

  // Check purchase record for buyers
  let hasPurchase = false;
  if (!isOwner && !isAdmin) {
    const { data: purchase } = await supabase
      .from("purchases")
      .select("id")
      .eq("buyer_id", user.id)
      .eq("photo_id", photoId)
      .maybeSingle();
    hasPurchase = !!purchase;
  }

  if (!isOwner && !isAdmin && !hasPurchase) {
    return NextResponse.json({ error: "Purchase required to download this photo." }, { status: 403 });
  }

  // Generate 24-hour signed URL
  const { data: signedData, error } = await supabase.storage
    .from("photos-original")
    .createSignedUrl(photo.original_path, 86400); // 24 hours

  if (error || !signedData?.signedUrl) {
    return NextResponse.json({ error: "Failed to generate download link." }, { status: 500 });
  }

  // Increment download count
  supabase
    .from("photos")
    .select("downloads_count")
    .eq("id", photoId)
    .single()
    .then(({ data }) => {
      if (data) {
        supabase.from("photos").update({ downloads_count: (data.downloads_count ?? 0) + 1 }).eq("id", photoId).then(() => {});
      }
    });

  return NextResponse.redirect(signedData.signedUrl);
}
