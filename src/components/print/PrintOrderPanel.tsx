"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Printer, ChevronDown, ChevronUp, ShoppingCart } from "lucide-react";
import { PRINT_PRODUCTS, calculatePrintPricing } from "@/lib/printful";
import type { PrintProductKey } from "@/lib/printful";

interface PrintOrderPanelProps {
  photoId: string;
  previewUrl: string;
  printProducts: Record<string, number>; // product_type → markup
  currentUserId: string | null;
}

export default function PrintOrderPanel({
  photoId, previewUrl, printProducts, currentUserId,
}: PrintOrderPanelProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<PrintProductKey | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>("");

  const availableProducts = (Object.keys(printProducts) as PrintProductKey[]).filter(
    (k) => k in PRINT_PRODUCTS
  );

  if (availableProducts.length === 0) return null;

  const pricing = selectedProduct
    ? calculatePrintPricing(selectedProduct, printProducts[selectedProduct] ?? 0)
    : null;

  const handleOrder = () => {
    if (!currentUserId) { router.push("/login?next=/photos/" + photoId); return; }
    if (!selectedProduct || !selectedSize) return;
    router.push(
      `/print-checkout?photoId=${photoId}&product=${selectedProduct}&size=${encodeURIComponent(selectedSize)}`
    );
  };

  return (
    <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/3 transition-colors"
      >
        <span className="flex items-center gap-2.5 text-white font-bold text-sm">
          <Printer className="w-4 h-4 text-amber-400" /> Order a Print
        </span>
        {open ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
      </button>

      {open && (
        <div className="border-t border-white/8 p-5 space-y-5">
          {/* Product selector */}
          <div>
            <p className="text-gray-400 text-xs mb-2 uppercase tracking-wider">Product</p>
            <div className="grid grid-cols-3 gap-2">
              {availableProducts.map((key) => {
                const p = PRINT_PRODUCTS[key];
                const isSelected = selectedProduct === key;
                return (
                  <button
                    key={key}
                    onClick={() => { setSelectedProduct(key); setSelectedSize(""); }}
                    className={`flex flex-col items-center gap-1 p-3 rounded-xl border text-center transition-all ${
                      isSelected
                        ? "border-amber-400/50 bg-amber-400/8"
                        : "border-white/8 bg-white/3 hover:border-white/15"
                    }`}
                  >
                    <span className="text-xl">{p.icon}</span>
                    <span className={`text-xs font-medium ${isSelected ? "text-amber-400" : "text-gray-300"}`}>
                      {p.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size selector */}
          {selectedProduct && (
            <div>
              <p className="text-gray-400 text-xs mb-2 uppercase tracking-wider">Size</p>
              <div className="flex flex-wrap gap-2">
                {PRINT_PRODUCTS[selectedProduct].sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                      selectedSize === size
                        ? "bg-amber-400 text-black border-amber-400"
                        : "border-white/10 text-gray-400 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mockup preview + pricing */}
          {selectedProduct && (
            <div className="space-y-3">
              {/* CSS-based product mockup */}
              <div className="relative rounded-xl overflow-hidden bg-[#0d0d0d] aspect-square flex items-center justify-center">
                {selectedProduct === "mug" ? (
                  <div className="relative w-32 h-32">
                    <div className="absolute inset-0 bg-white rounded-2xl flex items-center justify-center overflow-hidden shadow-lg">
                      <div className="w-24 h-20 overflow-hidden rounded">
                        <Image src={previewUrl} alt="Mug preview" fill className="object-cover" unoptimized sizes="96px" />
                      </div>
                    </div>
                    <div className="absolute right-0 top-4 w-5 h-16 border-4 border-gray-300 rounded-r-full" />
                  </div>
                ) : selectedProduct === "tshirt" ? (
                  <div className="relative w-36 h-40 flex items-center justify-center">
                    <div className="absolute inset-0 bg-white/10 rounded-2xl" style={{ clipPath: "polygon(20% 0%, 80% 0%, 95% 15%, 100% 100%, 0% 100%, 5% 15%)" }} />
                    <div className="relative w-24 h-20 mt-6 overflow-hidden rounded-lg">
                      <Image src={previewUrl} alt="T-shirt preview" fill className="object-cover" unoptimized sizes="96px" />
                    </div>
                  </div>
                ) : (
                  <div className={`relative overflow-hidden rounded-lg shadow-2xl ${
                    selectedProduct === "phone_case" ? "w-20 h-36" : "w-36 h-48"
                  }`}>
                    <Image src={previewUrl} alt="Print preview" fill className="object-cover" unoptimized sizes="160px" />
                    {selectedProduct === "canvas" && (
                      <div className="absolute inset-0 border-8 border-white/5 rounded-sm pointer-events-none" />
                    )}
                  </div>
                )}
              </div>

              {/* Price breakdown */}
              {pricing && (
                <div className="bg-[#0a0a0a] border border-white/8 rounded-xl p-4 space-y-2 text-sm">
                  <div className="flex justify-between text-gray-500 text-xs">
                    <span>Base cost (print + shipping)</span>
                    <span>${pricing.baseCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-500 text-xs">
                    <span>Photographer markup</span>
                    <span>+${(printProducts[selectedProduct] ?? 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-white font-bold pt-1 border-t border-white/8">
                    <span>Total</span>
                    <span className="text-amber-400 text-base">${pricing.sellingPrice.toFixed(2)}</span>
                  </div>
                  <p className="text-green-400/70 text-xs pt-0.5">
                    💚 ${pricing.photographerEarnings.toFixed(2)} goes to the photographer
                  </p>
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleOrder}
            disabled={!selectedProduct || !selectedSize}
            className="w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 disabled:bg-amber-400/30 disabled:cursor-not-allowed text-black font-black py-3 rounded-xl text-sm transition-colors"
          >
            <ShoppingCart className="w-4 h-4" />
            {selectedProduct && selectedSize
              ? `Order ${PRINT_PRODUCTS[selectedProduct].label} — $${pricing?.sellingPrice.toFixed(2)}`
              : "Select product & size"}
          </button>

          <p className="text-gray-600 text-xs text-center">
            Fulfilled by Printful · Ships in 2–5 business days
          </p>
        </div>
      )}
    </div>
  );
}
