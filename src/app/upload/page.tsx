import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import UploadForm from "./UploadForm";
import type { Profile } from "@/types/database";

export const metadata = {
  title: "Upload a Photo — PixelsBee",
};

export default async function UploadPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/upload");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "photographer") {
    redirect("/?error=not_photographer");
  }

  return <UploadForm profile={profile as Profile} />;
}
