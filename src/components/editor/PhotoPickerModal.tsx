"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { X, Loader2, ImageIcon } from "lucide-react";

interface PickerPhoto {
  id: string;
  title: string;
  preview_path: string;
  price_personal: number | null;
}

interface PhotoPickerModalProps {
  onInsert: (photo: PickerPhoto, previewUrl: string) => void;
  onClose: () => void;
}

export default function PhotoPickerModal({ onInsert, onClose }: PhotoPickerModalProps) {
  const [photos, setPhotos] = useState<PickerPhoto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data } = await supabase
        .from("photos")
        .select("id, title, preview_path, price_personal")
        .eq("photographer_id", user.id)
        .eq("status", "approved")
        .order("created_at", { ascending: false });
      setPhotos((data ?? []) as PickerPhoto[]);
      setLoading(false);
    }
    load();
  }, []);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <p className="text-white font-bold">Insert Photo from Portfolio</p>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-4">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
            </div>
          ) : photos.length === 0 ? (
            <div className="text-center py-16">
              <ImageIcon className="w-10 h-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No approved photos in your portfolio yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {photos.map((photo) => {
                const url = `${supabaseUrl}/storage/v1/object/public/photos-preview/${photo.preview_path}`;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => onInsert(photo, url)}
                    className="group relative aspect-square rounded-xl overflow-hidden border border-white/8 hover:border-amber-400/30 transition-all"
                  >
                    <Image src={url} alt={photo.title} fill className="object-cover" unoptimized />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-end">
                      <p className="text-white text-xs font-medium px-2 pb-2 opacity-0 group-hover:opacity-100 transition-opacity line-clamp-2">
                        {photo.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
