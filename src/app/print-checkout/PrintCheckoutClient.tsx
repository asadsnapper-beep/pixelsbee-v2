"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { getStripe } from "@/lib/stripe";
import { PRINT_PRODUCTS, calculatePrintPricing } from "@/lib/printful";
import type { PrintProductKey } from "@/lib/printful";
import type { DbPhotoWithPhotographer } from "@/types/database";
import { ArrowLeft, Lock, Loader2, AlertCircle, Printer, Truck } from "lucide-react";

interface ShippingForm {
  name: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  country: string;
  zip: string;
}

// ─── Inner payment form ───────────────────────────────────────────────────────
function PaymentForm({
  photoId, productKey, size, shipping, amount,
}: {
  photoId: string;
  productKey: string;
  size: string;
  shipping: ShippingForm;
  amount: number;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true); setError(null);

    const { error: submitErr } = await elements.submit();
    if (submitErr) { setError(submitErr.message ?? "Validation failed."); setLoading(false); return; }

    const { error: confirmErr } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/print-success?photoId=${photoId}&product=${productKey}&size=${encodeURIComponent(size)}`,
      },
    });

    if (confirmErr) { setError(confirmErr.message ?? "Payment failed."); setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <PaymentElement options={{ layout: "accordion" }} />
      {error && (
        <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}
      <button
        type="submit" disabled={loading || !stripe}
        className="w-full flex items-center justify-center gap-2.5 bg-amber-400 hover:bg-amber-300 disabled:bg-amber-400/40 disabled:cursor-not-allowed text-black font-black py-4 rounded-xl text-base transition-colors"
      >
        {loading
          ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing…</>
          : <><Lock className="w-5 h-5" /> Pay ${amount.toFixed(2)}</>}
      </button>
    </form>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
interface Props {
  photo: DbPhotoWithPhotographer;
  previewUrl: string;
  productKey: PrintProductKey;
  size: string;
  markup: number;
  userId: string;
}

const COUNTRIES = [
  { code: "US", name: "United States" }, { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" }, { code: "AU", name: "Australia" },
  { code: "BD", name: "Bangladesh" }, { code: "IN", name: "India" },
  { code: "DE", name: "Germany" }, { code: "FR", name: "France" },
  { code: "SG", name: "Singapore" }, { code: "AE", name: "UAE" },
];

export default function PrintCheckoutClient({ photo, previewUrl, productKey, size, markup, userId }: Props) {
  const product = PRINT_PRODUCTS[productKey];
  const pricing = calculatePrintPricing(productKey, markup);

  const [shipping, setShipping] = useState<ShippingForm>({
    name: "", address1: "", address2: "", city: "", state: "", country: "US", zip: "",
  });
  const [shippingComplete, setShippingComplete] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [initLoading, setInitLoading] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  const shippingValid =
    shipping.name && shipping.address1 && shipping.city && shipping.country && shipping.zip;

  const handleShippingNext = async () => {
    if (!shippingValid) return;
    setInitLoading(true); setInitError(null);
    try {
      const res = await fetch("/api/stripe/create-print-payment-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photoId: photo.id,
          productType: productKey,
          size,
          markup,
          shipping,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to initialize payment.");
      setClientSecret(data.clientSecret);
      setShippingComplete(true);
    } catch (err) {
      setInitError(err instanceof Error ? err.message : "Error");
    } finally {
      setInitLoading(false);
    }
  };

  const field = (label: string, key: keyof ShippingForm, placeholder: string, half = false) => (
    <div className={half ? "" : "col-span-2"}>
      <label className="text-gray-400 text-xs mb-1.5 block">{label}</label>
      <input
        value={shipping[key]}
        onChange={(e) => setShipping((s) => ({ ...s, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-amber-400/40"
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />
      </div>
      <div className="max-w-4xl mx-auto relative">
        {/* Header */}
        <Link href={`/photos/${photo.id}`} className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-200 text-sm mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to photo
        </Link>

        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
            <span className="text-black font-black text-sm">P</span>
          </div>
          <span className="text-white font-bold text-xl tracking-tight">
            Pixels<span className="text-amber-400">Bee</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* ── Order summary ── */}
          <div className="space-y-4">
            <h2 className="text-white font-black text-xl">Print Order</h2>

            <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
              <div className="relative h-48 bg-[#0d0d0d]">
                <Image src={previewUrl} alt={photo.title} fill className="object-contain" unoptimized />
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <p className="text-white font-bold">{photo.title}</p>
                  <p className="text-gray-500 text-sm">by {photo.photographer.full_name}</p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-xl">{product.icon}</span>
                  <div>
                    <p className="text-white font-semibold">{product.label}</p>
                    <p className="text-gray-500 text-xs">{size} · {product.description}</p>
                  </div>
                </div>
                <div className="space-y-2 pt-2 border-t border-white/8 text-sm">
                  <div className="flex justify-between text-gray-500 text-xs">
                    <span>Print + fulfillment</span>
                    <span>${pricing.baseCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-500 text-xs">
                    <span>Photographer markup</span>
                    <span>+${markup.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-white font-bold pt-1 border-t border-white/8">
                    <span>Total</span>
                    <span className="text-amber-400 text-lg">${pricing.sellingPrice.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-green-500/5 border border-green-500/15 rounded-xl px-4 py-3">
              <p className="text-green-400/80 text-xs">
                💚 ${pricing.photographerEarnings.toFixed(2)} goes to the photographer.
              </p>
            </div>

            <div className="bg-[#111] border border-white/8 rounded-xl p-4 space-y-2">
              <p className="text-white font-semibold text-sm flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-400" /> Shipping
              </p>
              <p className="text-gray-400 text-xs leading-relaxed">
                Fulfilled by Printful. Standard shipping 3–7 business days after production (2–5 days).
                Tracking number sent to your email.
              </p>
            </div>

            <div className="bg-amber-400/5 border border-amber-400/15 rounded-xl px-4 py-3">
              <p className="text-amber-400/80 text-xs font-medium mb-1">Test card</p>
              <p className="text-gray-500 text-xs font-mono">4242 4242 4242 4242 · Any future date · Any CVC</p>
            </div>
          </div>

          {/* ── Right: Shipping + Payment ── */}
          <div>
            {/* Step indicator */}
            <div className="flex items-center gap-3 mb-5">
              <div className={`flex items-center gap-2 text-sm font-semibold ${!shippingComplete ? "text-amber-400" : "text-gray-500"}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${!shippingComplete ? "bg-amber-400 text-black" : "bg-green-500/20 text-green-400"}`}>
                  {shippingComplete ? "✓" : "1"}
                </div>
                Shipping
              </div>
              <div className="flex-1 h-px bg-white/10" />
              <div className={`flex items-center gap-2 text-sm font-semibold ${shippingComplete ? "text-amber-400" : "text-gray-600"}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${shippingComplete ? "bg-amber-400 text-black" : "bg-white/8 text-gray-600"}`}>2</div>
                Payment
              </div>
            </div>

            <div className="bg-[#111] border border-white/8 rounded-2xl p-5">
              {!shippingComplete ? (
                <div className="space-y-4">
                  <h3 className="text-white font-bold flex items-center gap-2">
                    <Printer className="w-4 h-4 text-amber-400" /> Shipping Address
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {field("Full Name *", "name", "Jane Smith")}
                    {field("Address Line 1 *", "address1", "123 Main St")}
                    {field("Address Line 2", "address2", "Apt 4B")}
                    {field("City *", "city", "New York", true)}
                    {field("State / Province", "state", "NY", true)}
                    <div>
                      <label className="text-gray-400 text-xs mb-1.5 block">Country *</label>
                      <select
                        value={shipping.country}
                        onChange={(e) => setShipping((s) => ({ ...s, country: e.target.value }))}
                        className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-amber-400/40"
                      >
                        {COUNTRIES.map(({ code, name }) => (
                          <option key={code} value={code}>{name}</option>
                        ))}
                      </select>
                    </div>
                    {field("ZIP / Postal Code *", "zip", "10001", true)}
                  </div>

                  {initError && (
                    <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                      <AlertCircle className="w-4 h-4 shrink-0" /> {initError}
                    </div>
                  )}

                  <button
                    onClick={handleShippingNext}
                    disabled={!shippingValid || initLoading}
                    className="w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 disabled:bg-amber-400/30 disabled:cursor-not-allowed text-black font-black py-3.5 rounded-xl transition-colors"
                  >
                    {initLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowLeft className="w-4 h-4 rotate-180" />}
                    Continue to Payment
                  </button>
                </div>
              ) : clientSecret ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-white font-bold">Payment</h3>
                    <button onClick={() => { setShippingComplete(false); setClientSecret(null); }} className="text-gray-500 hover:text-gray-300 text-xs transition-colors">
                      ← Edit shipping
                    </button>
                  </div>
                  <Elements stripe={getStripe()} options={{ clientSecret, appearance: { theme: "night" } }}>
                    <PaymentForm
                      photoId={photo.id}
                      productKey={productKey}
                      size={size}
                      shipping={shipping}
                      amount={pricing.sellingPrice}
                    />
                  </Elements>
                </div>
              ) : (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
