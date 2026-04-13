import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import WriteArticleClient from "./WriteArticleClient";

export const metadata = { title: "Write Article — PixelsBee" };

export default async function WriteArticlePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/articles/write");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status, full_name, avatar_url")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "photographer") redirect("/articles");

  return <WriteArticleClient userId={user.id} authorName={profile.full_name ?? ""} />;
}
