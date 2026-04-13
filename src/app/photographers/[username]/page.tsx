import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import ProfileClient from "./ProfileClient";

interface Props {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("full_name, bio, avatar_url")
    .eq("username", username)
    .single();

  if (!data) return { title: "Photographer Not Found — PixelsBee" };

  return {
    title: `${data.full_name} (@${username}) — PixelsBee`,
    description: data.bio ?? `Wildlife photography by ${data.full_name} on PixelsBee.`,
    openGraph: {
      images: data.avatar_url ? [data.avatar_url] : [],
    },
  };
}

export default async function PhotographerPage({ params }: Props) {
  const { username } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .eq("role", "photographer")
    .single();

  if (!profile) notFound();

  return <ProfileClient profile={profile as Profile} />;
}
