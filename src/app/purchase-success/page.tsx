"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Download, Loader2, AlertCircle, ArrowRight, Home } from "lucide-react";

const LICENSE_LABELS: Record<string, string> = {
  personal: "Personal Use", editorial: "Editorial",
  commercial: "Commercial", exclusive: "Exclusive Rights",
};

function SuccessContent() {
  const searchParams = useSearchParams();
  const photoId = searchParams.get("photoId");
  const licenseType = searchParams.get("licenseType");
  const redirectStatus = searchParams.get("redirect_status");
  const paymentIntent = searchParams.get("payment_intent");

  const [status, setStatus] = useState<"loading" | "success" | "failed">("loading");

  useEffect(() => {
    if (redirectStatus === "succeeded") {
      // Small delay to allow webhook to process
      setTimeout(() => setStatus("success"), 1500);
    } else if (redirectStatus === "failed" || redirectStatus === "canceled") {
      setStatus("failed");
    } else {
      setStatus("success"); // fallback
    }
  }, [redirectStatus]);

  if (status === "loading") {
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 bg-amber-400/10 rounded-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
        </div>
        <h1 className="text-2xl font-black text-white">Confirming payment…</h1>
        <p className="text-gray-400 text-sm">Please wait a moment.</p>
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
            Try again <ArrowRight className="w-4 h-4" />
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
        <h1 className="text-3xl font-black text-white mb-2">Purchase Complete!</h1>
        <p className="text-gray-400 text-sm leading-relaxed">
          Your {licenseType ? LICENSE_LABELS[licenseType] : ""} license has been activated.
          The full-resolution original is ready to download.
        </p>
      </div>

      {/* Download button */}
      {photoId && (
        <a
          href={`/api/download/${photoId}`}
          className="w-full flex items-center justify-center gap-2.5 bg-amber-400 hover:bg-amber-300 text-black font-black py-4 rounded-xl text-base transition-colors"
        >
          <Download className="w-5 h-5" /> Download Original
        </a>
      )}

      <p className="text-gray-600 text-xs">
        A receipt has been sent to your email. The download link is valid for 24 hours.
      </p>

      {/* What's next */}
      <div className="w-full bg-[#111] border border-white/8 rounded-2xl p-5 text-left space-y-3">
        <p className="text-white font-semibold text-sm">What&apos;s next?</p>
        {[
          { label: "View your purchases", href: "/dashboard/purchases" },
          { label: "Explore more photos", href: "/" },
          { label: photoId ? "Back to this photo" : "Browse gallery", href: photoId ? `/photos/${photoId}` : "/" },
        ].map(({ label, href }) => (
          <Link key={label} href={href} className="flex items-center justify-between text-gray-300 hover:text-white text-sm transition-colors group">
            {label}
            <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-gray-300 transition-colors" />
          </Link>
        ))}
      </div>

      <Link href="/" className="flex items-center gap-2 text-gray-500 hover:text-gray-300 text-sm transition-colors">
        <Home className="w-4 h-4" /> Back to PixelsBee
      </Link>
    </div>
  );
}

export default function PurchaseSuccessPage() {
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
          <SuccessContent />
        </Suspense>
      </div>
    </div>
  );
}
