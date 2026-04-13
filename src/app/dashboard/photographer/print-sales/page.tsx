import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PrintOrder } from "@/types/database";
import PrintSalesDashboard from "./PrintSalesDashboard";

export const metadata = { title: "Print Sales — PixelsBee" };

interface PrintOrderWithPhoto extends PrintOrder {
  photo: { id: string; title: string; preview_path: string } | null;
}

export default async function PrintSalesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "photographer") redirect("/");

  const { data: orders } = await supabase
    .from("print_orders")
    .select("*, photo:photos!photo_id(id, title, preview_path)")
    .eq("photographer_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <PrintSalesDashboard
      orders={(orders ?? []) as PrintOrderWithPhoto[]}
    />
  );
}
