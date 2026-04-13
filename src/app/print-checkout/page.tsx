import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PRINT_PRODUCTS } from "@/lib/printful";
import type { PrintProductKey } from "@/lib/printful";
import type { DbPhotoWithPhotographer } from "@/types/database";
import PrintCheckoutClient from "./PrintCheckoutClient";

export const metadata = { title: "Order Print — PixelsBee" };

export default async function PrintCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ photoId?: string; product?: string; size?: string }>;
}) {
  const { photoId, product, size } = await searchParams;

  if (!photoId || !product || !size) redirect("/");

  const productKey = product as PrintProductKey;
  if (!(productKey in PRINT_PRODUCTS)) redirect("/");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/print-checkout?photoId=${photoId}&product=${product}&size=${encodeURIComponent(size)}`);

  const { data: photo } = await supabase
    .from("photos")
    .select("*, photographer:profiles!photographer_id(*)")
    .eq("id", photoId)
    .eq("status", "approved")
    .single();

  if (!photo || !photo.print_enabled) redirect(`/photos/${photoId}`);

  const markup = (photo.print_products as Record<string, number>)[productKey];
  if (markup === undefined) redirect(`/photos/${photoId}`);

  const { data: { publicUrl: previewUrl } } = supabase.storage
    .from("photos-preview")
    .getPublicUrl((photo as DbPhotoWithPhotographer).preview_path);

  return (
    <PrintCheckoutClient
      photo={photo as DbPhotoWithPhotographer}
      previewUrl={previewUrl}
      productKey={productKey}
      size={size}
      markup={markup}
      userId={user.id}
    />
  );
}
