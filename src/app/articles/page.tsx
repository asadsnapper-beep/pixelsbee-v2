import { createClient } from "@/lib/supabase/server";
import type { ArticleWithAuthor } from "@/types/database";
import ArticlesClient from "./ArticlesClient";

export const metadata = {
  title: "Articles — PixelsBee",
  description: "Wildlife photography guides, stories, and techniques from Bangladesh's top photographers.",
};

export default async function ArticlesPage() {
  const supabase = await createClient();

  const { data: articles } = await supabase
    .from("articles")
    .select("*, author:profiles!author_id(id, full_name, avatar_url, username)")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  return <ArticlesClient articles={(articles ?? []) as ArticleWithAuthor[]} />;
}
