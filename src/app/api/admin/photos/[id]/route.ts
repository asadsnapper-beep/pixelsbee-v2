import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return null;
  return user;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const admin_user = await requireAdmin();
  if (!admin_user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json() as {
    action: "approve" | "reject" | "feature" | "unfeature";
    reason?: string;
  };
  const { action, reason } = body;
  const admin = createAdminClient();

  let update: Record<string, unknown> = {};
  if (action === "approve")   update = { status: "approved", rejection_reason: null };
  else if (action === "reject") update = { status: "rejected", rejection_reason: reason ?? "Does not meet quality standards." };
  else if (action === "feature")   update = { featured: true };
  else if (action === "unfeature") update = { featured: false };
  else return NextResponse.json({ error: "Invalid action" }, { status: 400 });

  const { error } = await admin.from("photos").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true, action });
}
