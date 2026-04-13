"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck, Lock, ArrowLeft, Loader2, AlertCircle, CheckCircle2,
} from "lucide-react";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { getStripe } from "@/lib/stripe";
import type { DbPhotoWithPhotographer, LicenseType } from "@/types/database";

const LICENSE_LABELS: Record<LicenseType, string> = {
  personal: "Personal Use", editorial: "Editorial", commercial: "Commercial", exclusive: "Exclusive Rights",
};

// ─── Inner payment form ───────────────────────────────────────────────────────
function PaymentForm({
  photoId, licenseType, amount,
}: { photoId: string; licenseType: LicenseType; amount: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError(null);

    const { error: submitErr } = await elements.submit();
    if (submitErr) { setError(submitErr.message ?? "Validation failed."); setLoading(false); return; }

    const { error: confirmErr } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/purchase-success?photoId=${photoId}&licenseType=${licenseType}`,
      },
    });

    if (confirmErr) {
      setError(confirmErr.message ?? "Payment failed. Please try again.");
      setLoading(false);
    }
    // On success Stripe redirects — no need to setLoading(false)
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <PaymentElement options={{ layout: "accordion" }} />

      {error && (
        <div className="flex items-start gap-2.5 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !stripe}
        className="w-full flex items-center justify-center gap-2.5 bg-amber-400 hover:bg-amber-300 disabled:bg-amber-400/40 disabled:cursor-not-allowed text-black font-black py-4 rounded-xl text-base transition-colors"
      >
        {loading ? (
          <><Loader2 className="w-5 h-5 animate-spin" /> Processing…</>
        ) : (
          <><Lock className="w-5 h-5" /> Pay ${amount.toFixed(2)}</>
        )}
      </button>

      <div className="flex items-center justify-center gap-4 text-gray-600 text-xs pt-1">
        <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-green-400" /> SSL Encrypted</span>
        <span className="flex items-center gap-1">
          <svg viewBox="0 0 60 25" className="h-4 fill-current"><path d="M6 11.8c0-1.8 1.5-2.5 3.8-2.5 1.7 0 3.8.5 5.5 1.4V6.5C13.5 5.6 11.7 5 9.8 5 5 5 2 7.4 2 12c0 7.1 9.8 6 9.8 9 0 2.1-1.8 2.8-4.2 2.8-1.8 0-4.2-.8-6-1.9v4.4C3.4 27.2 5.6 28 7.6 28c5 0 8.3-2.5 8.3-7.1C15.9 13.5 6 14.8 6 11.8zm16.8-10l-5 1.1v3.6l5-1.1V1.8zm-5 5.4v20.6h5V7.2h-5zm11.4 0l-.2 2.4C30.2 8 32 7 34.5 7 39 7 42 10 42 15.1v12.7h-5V15.8c0-2.9-1.5-4.4-3.8-4.4-2.5 0-4 1.6-4 4.6v11.8h-5V7.2h4.8l.2.0zm22.8-.3c-5.5 0-9 3.8-9 10.1 0 6.8 3.8 10.8 9.8 10.8 2.8 0 5-.7 6.8-2.1l-1.8-3.4c-1.3.9-2.8 1.4-4.5 1.4-2.8 0-4.6-1.4-5.1-4.1H60c.1-.6.1-1.2.1-1.8C60.1 11 57.1 7 52 6.9zm-3.8 8.1c.3-2.8 1.9-4.4 3.8-4.4 2.2 0 3.5 1.5 3.5 4.4h-7.3z"/></svg>
          Powered by Stripe
        </span>
      </div>
    </form>
  );
}

// ─── Main checkout client ─────────────────────────────────────────────────────
export default function CheckoutClient({
  photo, previewUrl, licenseType,
}: {
  photo: DbPhotoWithPhotographer;
  previewUrl: string;
  licenseType: LicenseType;
}) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [amount, setAmount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/stripe/create-payment-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoId: photo.id, licenseType }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to initialize payment.");
        setClientSecret(data.clientSecret);
        setAmount(data.amount);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Payment initialization failed.");
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [photo.id, licenseType]);

  const priceMap: Record<LicenseType, number | null> = {
    personal:   photo.license_personal  ? photo.price_personal  : null,
    editorial:  photo.license_editorial ? photo.price_editorial : null,
    commercial: photo.license_commercial ? photo.price_commercial : null,
    exclusive:  photo.license_exclusive  ? photo.price_exclusive  : null,
  };
  const displayAmount = amount || priceMap[licenseType] || 0;
  const photographerEarnings = Math.round(displayAmount * 0.85 * 100) / 100;

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      {/* Ambient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-4xl mx-auto relative">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 justify-center mb-8">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
            <span className="text-black font-black text-sm">P</span>
          </div>
          <span className="text-white font-bold text-xl tracking-tight">
            Pixels<span className="text-amber-400">Bee</span>
          </span>
        </Link>

        {/* Back */}
        <Link
          href={`/photos/${photo.id}`}
          className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-200 text-sm mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to photo
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* ── Order summary ─────────────────────────── */}
          <div className="space-y-4">
            <h2 className="text-white font-black text-xl">Order Summary</h2>

            <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
              {/* Photo thumb */}
              <div className="relative h-48 bg-[#0d0d0d]">
                <Image src={previewUrl} alt={photo.title} fill className="object-contain" unoptimized />
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <p className="text-white font-bold">{photo.title}</p>
                  <p className="text-gray-500 text-sm">by {photo.photographer.full_name}</p>
                </div>

                <div className="flex items-center justify-between py-2 border-t border-white/8">
                  <span className="text-gray-400 text-sm">License</span>
                  <span className="text-white text-sm font-semibold">{LICENSE_LABELS[licenseType]}</span>
                </div>

                <div className="flex items-center justify-between py-2 border-t border-white/8">
                  <span className="text-gray-400 text-sm">Subtotal</span>
                  <span className="text-white text-sm">${displayAmount.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between py-2 border-t border-white/8">
                  <span className="text-gray-400 text-sm">Platform fee</span>
                  <span className="text-gray-400 text-sm">Included</span>
                </div>

                <div className="flex items-center justify-between py-3 border-t border-white/8">
                  <span className="text-white font-bold">Total</span>
                  <span className="text-amber-400 font-black text-xl">${displayAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Photographer earnings note */}
            <div className="bg-green-500/5 border border-green-500/15 rounded-xl px-4 py-3">
              <p className="text-green-400/80 text-xs">
                💚 ${photographerEarnings.toFixed(2)} (85%) goes directly to the photographer.
              </p>
            </div>

            {/* What you get */}
            <div className="bg-[#111] border border-white/8 rounded-xl p-4 space-y-2">
              <p className="text-white font-semibold text-sm mb-3">What you get</p>
              {[
                "Full resolution original file",
                `${LICENSE_LABELS[licenseType]} license`,
                "Instant download after payment",
                "24-hour secure download link",
                "Digital license certificate",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 text-gray-300 text-xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          {/* ── Payment form ──────────────────────────── */}
          <div>
            <h2 className="text-white font-black text-xl mb-4">Payment</h2>

            <div className="bg-[#111] border border-white/8 rounded-2xl p-5">
              {loading ? (
                <div className="flex flex-col items-center py-10 gap-3">
                  <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
                  <p className="text-gray-500 text-sm">Preparing secure payment…</p>
                </div>
              ) : error ? (
                <div className="flex items-start gap-2.5 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-red-400 text-sm font-medium">{error}</p>
                    <Link href={`/photos/${photo.id}`} className="text-red-400/70 text-xs underline mt-1 inline-block">
                      Go back
                    </Link>
                  </div>
                </div>
              ) : clientSecret ? (
                <Elements
                  stripe={getStripe()}
                  options={{ clientSecret, appearance: { theme: "night" } }}
                >
                  <PaymentForm
                    photoId={photo.id}
                    licenseType={licenseType}
                    amount={displayAmount}
                  />
                </Elements>
              ) : null}
            </div>

            {/* Test card hint */}
            <div className="mt-4 bg-amber-400/5 border border-amber-400/15 rounded-xl px-4 py-3">
              <p className="text-amber-400/80 text-xs font-medium mb-1">Test card (Stripe test mode)</p>
              <p className="text-gray-500 text-xs font-mono">4242 4242 4242 4242 · Any future date · Any CVC</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
