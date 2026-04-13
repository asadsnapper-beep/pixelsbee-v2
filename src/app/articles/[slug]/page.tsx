import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ArticleWithAuthor, ArticleComment } from "@/types/database";
import ArticleDetailClient from "./ArticleDetailClient";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("articles").select("title, seo_title, seo_description, excerpt").eq("slug", slug).single();
  if (!data) return { title: "Article — PixelsBee" };
  return {
    title: `${data.seo_title ?? data.title} — PixelsBee`,
    description: data.seo_description ?? data.excerpt ?? "",
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: article } = await supabase
    .from("articles")
    .select("*, author:profiles!author_id(*)")
    .eq("slug", slug)
    .single();

  if (!article || article.status !== "published") notFound();

  // Increment view count (fire & forget)
  supabase.from("articles").update({ view_count: (article.view_count ?? 0) + 1 }).eq("id", article.id).then(() => {});

  // Comments
  const { data: comments } = await supabase
    .from("article_comments")
    .select("*, author:profiles!author_id(id, full_name, avatar_url, username)")
    .eq("article_id", article.id)
    .order("created_at", { ascending: true });

  // Related articles (same species tags, or same type)
  const { data: related } = await supabase
    .from("articles")
    .select("id, title, slug, cover_image_url, article_type, read_time_mins, author:profiles!author_id(full_name)")
    .eq("status", "published")
    .neq("id", article.id)
    .overlaps("species_tags", article.species_tags.length > 0 ? article.species_tags : ["__none__"])
    .limit(3);

  const { data: relatedFallback } = !related?.length
    ? await supabase
        .from("articles")
        .select("id, title, slug, cover_image_url, article_type, read_time_mins, author:profiles!author_id(full_name)")
        .eq("status", "published")
        .eq("article_type", article.article_type)
        .neq("id", article.id)
        .limit(3)
    : { data: null };

  // Current user
  const { data: { user } } = await supabase.auth.getUser();
  let userLiked = false;
  if (user) {
    const { data: like } = await supabase
      .from("article_likes")
      .select("user_id")
      .eq("user_id", user.id)
      .eq("article_id", article.id)
      .maybeSingle();
    userLiked = !!like;
  }

  return (
    <ArticleDetailClient
      article={article as ArticleWithAuthor}
      comments={(comments ?? []) as ArticleComment[]}
      related={related ?? relatedFallback ?? []}
      currentUserId={user?.id ?? null}
      userLiked={userLiked}
    />
  );
}
