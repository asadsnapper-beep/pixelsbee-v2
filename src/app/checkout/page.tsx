import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { DbPhotoWithPhotographer, LicenseType } from "@/types/database";
import CheckoutClient from "./CheckoutClient";

export const metadata = { title: "Checkout — PixelsBee" };

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ photoId?: string; licenseType?: string }>;
}) {
  const { photoId, licenseType } = await searchParams;
  if (!photoId || !licenseType) redirect("/");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/checkout?photoId=${photoId}&licenseType=${licenseType}`);

  const { data: photo } = await supabase
    .from("photos")
    .select("*, photographer:profiles!photographer_id(*)")
    .eq("id", photoId)
    .eq("status", "approved")
    .single();

  if (!photo) redirect("/");

  const { data: { publicUrl: previewUrl } } = supabase.storage
    .from("photos-preview")
    .getPublicUrl((photo as DbPhotoWithPhotographer).preview_path);

  return (
    <CheckoutClient
      photo={photo as DbPhotoWithPhotographer}
      previewUrl={previewUrl}
      licenseType={licenseType as LicenseType}
    />
  );
}
