import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Article } from "@/types/database";
import WriteArticleClient from "../../write/WriteArticleClient";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: article } = await supabase
    .from("articles")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!article || article.author_id !== user.id) redirect("/articles");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  return (
    <WriteArticleClient
      userId={user.id}
      authorName={profile?.full_name ?? ""}
      initialData={article as Article}
    />
  );
}
