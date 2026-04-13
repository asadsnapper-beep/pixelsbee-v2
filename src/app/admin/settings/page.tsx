import { createAdminClient } from "@/lib/supabase/admin";
import SettingsClient from "./SettingsClient";

export const metadata = { title: "Settings — Admin" };

export default async function AdminSettingsPage() {
  const admin = createAdminClient();
  const { data } = await admin.from("platform_settings").select("key, value, description").order("key");

  const settings: Record<string, { value: string; description: string | null }> = {};
  for (const row of data ?? []) {
    settings[row.key] = { value: row.value, description: row.description };
  }

  return <SettingsClient initialSettings={settings} />;
}
