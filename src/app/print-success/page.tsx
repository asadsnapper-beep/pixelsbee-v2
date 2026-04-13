"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2, Loader2, AlertCircle, Truck, Home, Package,
} from "lucide-react";
import { PRINT_PRODUCTS } from "@/lib/printful";
import type { PrintProductKey } from "@/lib/printful";

function PrintSuccessContent() {
  const searchParams = useSearchParams();
  const photoId = searchParams.get("photoId");
  const product = searchParams.get("product") as PrintProductKey | null;
  const size = searchParams.get("size");
  const redirectStatus = searchParams.get("redirect_status");

  const [status, setStatus] = useState<"loading" | "success" | "failed">("loading");

  useEffect(() => {
    if (redirectStatus === "succeeded") {
      setTimeout(() => setStatus("success"), 1800);
    } else if (redirectStatus === "failed" || redirectStatus === "canceled") {
      setStatus("failed");
    } else {
      setStatus("success");
    }
  }, [redirectStatus]);

  const productInfo = product && product in PRINT_PRODUCTS ? PRINT_PRODUCTS[product] : null;

  if (status === "loading") {
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 bg-amber-400/10 rounded-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
        </div>
        <h1 className="text-2xl font-black text-white">Confirming order…</h1>
        <p className="text-gray-400 text-sm">We&apos;re placing your print order with Printful.</p>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center">
          <AlertCircle className="w-8 h-8 text-red-400" />
        </div>
        <h1 className="text-2xl font-black text-white">Payment failed</h1>
        <p className="text-gray-400 text-sm max-w-sm">Your payment was not completed. You have not been charged.</p>
        {photoId && (
          <Link
            href={`/photos/${photoId}`}
            className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-6 py-3 rounded-xl text-sm transition-colors"
          >
            Try again
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 text-center max-w-md mx-auto">
      {/* Success icon */}
      <div className="relative">
        <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center">
          <CheckCircle2 className="w-10 h-10 text-green-400" />
        </div>
        <div className="absolute -right-1 -bottom-1 w-7 h-7 bg-amber-400 rounded-full flex items-center justify-center">
          <span className="text-black text-xs font-black">✓</span>
        </div>
      </div>

      <div>
        <h1 className="text-3xl font-black text-white mb-2">Order Placed!</h1>
        {productInfo && size && (
          <p className="text-gray-400 text-sm leading-relaxed">
            Your <span className="text-white font-semibold">{productInfo.icon} {productInfo.label}</span> ({size})
            is being sent to Printful for production.
          </p>
        )}
      </div>

      {/* Timeline */}
      <div className="w-full bg-[#111] border border-white/8 rounded-2xl p-5 text-left space-y-4">
        <p className="text-white font-semibold text-sm">What happens next</p>
        {[
          { icon: Package, label: "Production (2–5 days)", desc: "Printful prints your photo onto your chosen product.", done: true },
          { icon: Truck, label: "Shipping (3–7 days)", desc: "Your order ships with a tracking number sent to your email.", done: false },
          { icon: CheckCircle2, label: "Delivered", desc: "Enjoy your print!", done: false },
        ].map(({ icon: Icon, label, desc, done }) => (
          <div key={label} className="flex gap-3 items-start">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${done ? "bg-amber-400/15" : "bg-white/5"}`}>
              <Icon className={`w-4 h-4 ${done ? "text-amber-400" : "text-gray-600"}`} />
            </div>
            <div>
              <p className={`text-sm font-semibold ${done ? "text-white" : "text-gray-500"}`}>{label}</p>
              <p className="text-gray-600 text-xs mt-0.5">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="text-gray-600 text-xs">
        Order confirmation sent to your email. Check your dashboard for tracking updates.
      </p>

      <div className="flex gap-3 w-full">
        <Link
          href="/dashboard/photographer/print-sales"
          className="flex-1 text-center bg-white/8 hover:bg-white/12 text-gray-300 font-semibold py-3 rounded-xl text-sm transition-colors"
        >
          My Orders
        </Link>
        <Link href="/" className="flex-1 flex items-center justify-center gap-2 text-center bg-amber-400 hover:bg-amber-300 text-black font-black py-3 rounded-xl text-sm transition-colors">
          <Home className="w-4 h-4" /> Home
        </Link>
      </div>
    </div>
  );
}

export default function PrintSuccessPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4 py-16">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-96 h-96 bg-green-500/5 rounded-full blur-3xl" />
      </div>
      <div className="relative w-full">
        <Suspense fallback={
          <div className="flex justify-center">
            <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
          </div>
        }>
          <PrintSuccessContent />
        </Suspense>
      </div>
    </div>
  );
}
