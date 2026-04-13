import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Download, ArrowLeft, ShoppingBag } from "lucide-react";

export const metadata = { title: "My Purchases — PixelsBee" };

const LICENSE_LABELS: Record<string, string> = {
  personal: "Personal Use", editorial: "Editorial",
  commercial: "Commercial", exclusive: "Exclusive Rights",
};

interface PurchaseWithPhoto {
  id: string;
  license_type: string;
  amount_paid: number;
  created_at: string;
  photo: {
    id: string;
    title: string;
    preview_path: string;
  };
}

export default async function PurchasesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: purchases } = await supabase
    .from("purchases")
    .select("id, license_type, amount_paid, created_at, photo:photos!photo_id(id, title, preview_path)")
    .eq("buyer_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <Link href="/" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-200 text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to PixelsBee
        </Link>

        <h1 className="text-2xl font-black text-white mb-6">My Purchases</h1>

        {(!purchases || purchases.length === 0) ? (
          <div className="text-center py-24">
            <ShoppingBag className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">You haven't purchased any photos yet.</p>
            <Link href="/" className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-5 py-2.5 rounded-xl text-sm transition-colors">
              Explore photos
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {(purchases as unknown as PurchaseWithPhoto[]).map((purchase) => (
              <div key={purchase.id} className="bg-[#111] border border-white/8 rounded-2xl p-4 flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-[#0d0d0d] overflow-hidden shrink-0">
                  {purchase.photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos-preview/${purchase.photo.preview_path}`}
                      alt={purchase.photo.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold text-sm truncate">
                    {purchase.photo?.title ?? "Untitled"}
                  </p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-gray-500 text-xs">{LICENSE_LABELS[purchase.license_type]}</span>
                    <span className="text-amber-400 text-xs font-semibold">${purchase.amount_paid.toFixed(2)}</span>
                    <span className="text-gray-600 text-xs">{new Date(purchase.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
                {purchase.photo && (
                  <a
                    href={`/api/download/${purchase.photo.id}`}
                    className="flex items-center gap-1.5 bg-amber-400/15 hover:bg-amber-400/25 text-amber-400 font-semibold text-xs px-3 py-2 rounded-lg transition-colors shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
