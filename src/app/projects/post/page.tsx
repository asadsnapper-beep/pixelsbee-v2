import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PostProjectForm from "./PostProjectForm";

export const metadata = { title: "Post a Project — PixelsBee" };

export default async function PostProjectPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/projects/post");

  return <PostProjectForm userId={user.id} />;
}
