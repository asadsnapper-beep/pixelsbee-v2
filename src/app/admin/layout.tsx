import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import AdminSidebar from "@/components/admin/AdminSidebar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Auth guard — regular client to verify session + role
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, avatar_url")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/");

  // Fetch badge counts with service role (bypasses RLS)
  const admin = createAdminClient();
  const [
    { count: pendingPhotographers },
    { count: pendingPhotos },
    { count: disputedProjects },
  ] = await Promise.all([
    admin.from("profiles").select("*", { count: "exact", head: true })
      .eq("role", "photographer").eq("status", "pending"),
    admin.from("photos").select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    admin.from("projects").select("*", { count: "exact", head: true })
      .eq("status", "cancelled"),
  ]);

  const badges = {
    photographers: pendingPhotographers ?? 0,
    photos: pendingPhotos ?? 0,
    projects: disputedProjects ?? 0,
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex">
      <AdminSidebar
        badges={badges}
        adminName={profile?.full_name ?? "Admin"}
      />
      {/* Main content */}
      <div className="flex-1 min-w-0 lg:ml-64">
        <div className="min-h-screen py-8 px-4 sm:px-8">
          {children}
        </div>
      </div>
    </div>
  );
}
