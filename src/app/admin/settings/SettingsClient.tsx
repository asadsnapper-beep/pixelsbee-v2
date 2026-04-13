"use client";

import { useState } from "react";
import { Settings, Save, CheckCircle2 } from "lucide-react";

interface SettingRow {
  value: string;
  description: string | null;
}

const SETTING_LABELS: Record<string, string> = {
  license_commission_pct: "License Commission (%)",
  print_commission_pct:   "Print Commission (%)",
  project_commission_pct: "Project Commission (%)",
  featured_photo_slots:   "Featured Photo Slots",
  featured_article_slots: "Featured Article Slots",
  auto_approve_photos:    "Auto-Approve Photos",
  max_upload_mb:          "Max Upload Size (MB)",
  support_email:          "Support Email",
};

const BOOLEAN_KEYS = ["auto_approve_photos"];

export default function SettingsClient({
  initialSettings,
}: {
  initialSettings: Record<string, SettingRow>;
}) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(initialSettings).map(([k, v]) => [k, v.value]))
  );
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function saveSetting(key: string) {
    setSaving(key);
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value: values[key] }),
    });
    setSaving(null);
    setSaved(key);
    setTimeout(() => setSaved(null), 2000);
  }

  const groups = [
    {
      label: "Revenue & Commissions",
      keys: ["license_commission_pct", "print_commission_pct", "project_commission_pct"],
    },
    {
      label: "Content",
      keys: ["featured_photo_slots", "featured_article_slots", "auto_approve_photos", "max_upload_mb"],
    },
    {
      label: "Platform",
      keys: ["support_email"],
    },
  ];

  return (
    <div className="space-y-8 lg:pt-0 pt-14 max-w-2xl">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-amber-400" /> Platform Settings
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Configure global platform behaviour</p>
      </div>

      {groups.map((group) => (
        <div key={group.label} className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/8">
            <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">{group.label}</p>
          </div>
          <div className="divide-y divide-white/5">
            {group.keys.filter((k) => k in initialSettings).map((key) => {
              const meta = initialSettings[key];
              const isBoolean = BOOLEAN_KEYS.includes(key);
              const isSaved = saved === key;
              const isSaving = saving === key;

              return (
                <div key={key} className="px-5 py-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium">{SETTING_LABELS[key] ?? key}</p>
                    {meta.description && (
                      <p className="text-gray-600 text-xs mt-0.5">{meta.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isBoolean ? (
                      <button
                        onClick={() => setValues((v) => ({ ...v, [key]: v[key] === "true" ? "false" : "true" }))}
                        className={`relative w-10 h-5.5 rounded-full transition-colors ${values[key] === "true" ? "bg-amber-400" : "bg-white/15"}`}
                        style={{ height: "22px", minWidth: "40px" }}
                      >
                        <span
                          className="absolute top-0.5 left-0.5 w-4.5 h-4.5 rounded-full bg-white transition-transform"
                          style={{
                            width: "18px",
                            height: "18px",
                            transform: values[key] === "true" ? "translateX(18px)" : "translateX(0)",
                          }}
                        />
                      </button>
                    ) : (
                      <input
                        type={key.includes("email") ? "email" : "text"}
                        value={values[key] ?? ""}
                        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                        className="bg-[#1a1a1a] border border-white/10 rounded-xl px-3 py-1.5 text-sm text-white focus:outline-none focus:border-amber-400/40 w-32 text-right"
                      />
                    )}
                    <button
                      onClick={() => saveSetting(key)}
                      disabled={isSaving}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                        isSaved
                          ? "bg-green-500/15 text-green-400"
                          : "bg-amber-400/15 text-amber-400 hover:bg-amber-400/25"
                      }`}
                    >
                      {isSaved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                      {isSaving ? "Saving…" : isSaved ? "Saved" : "Save"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
