import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { DbPhotoWithPhotographer, Purchase } from "@/types/database";
import PhotoDetailClient from "./PhotoDetailClient";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("photos")
    .select("title, description")
    .eq("id", id)
    .single();
  if (!data) return { title: "Photo — PixelsBee" };
  return {
    title: `${data.title} — PixelsBee`,
    description: data.description ?? `Buy this wildlife photo on PixelsBee.`,
  };
}

export default async function PhotoDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch photo + photographer profile
  const { data: photo } = await supabase
    .from("photos")
    .select("*, photographer:profiles!photographer_id(*)")
    .eq("id", id)
    .eq("status", "approved")
    .single();

  if (!photo) notFound();

  // Get public preview URL
  const { data: { publicUrl: previewUrl } } = supabase.storage
    .from("photos-preview")
    .getPublicUrl((photo as DbPhotoWithPhotographer).preview_path);

  // Check if current user already purchased this photo
  let existingPurchase: Purchase | null = null;
  if (user) {
    const { data } = await supabase
      .from("purchases")
      .select("*")
      .eq("buyer_id", user.id)
      .eq("photo_id", id)
      .maybeSingle();
    existingPurchase = data;
  }

  // Increment view count (fire and forget)
  supabase
    .from("photos")
    .update({ views_count: (photo.views_count ?? 0) + 1 })
    .eq("id", id)
    .then(() => {});

  return (
    <PhotoDetailClient
      photo={photo as DbPhotoWithPhotographer}
      previewUrl={previewUrl}
      existingPurchase={existingPurchase}
      currentUserId={user?.id ?? null}
    />
  );
}
