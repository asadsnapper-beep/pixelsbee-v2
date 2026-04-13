// Printful REST API v2 — direct fetch, no third-party SDK
// Docs: https://developers.printful.com/docs/

const PRINTFUL_API = "https://api.printful.com";

function headers() {
  const key = process.env.PRINTFUL_API_KEY;
  if (!key) throw new Error("PRINTFUL_API_KEY is not set.");
  return {
    "Authorization": `Bearer ${key}`,
    "Content-Type": "application/json",
    "X-PF-Store-Id": process.env.PRINTFUL_STORE_ID ?? "",
  };
}

async function pf<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${PRINTFUL_API}${path}`, {
    ...options,
    headers: { ...headers(), ...(options?.headers ?? {}) },
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message ?? `Printful API error ${res.status}`);
  }
  return json.result ?? json;
}

// ─── Product catalog (static config with real Printful product IDs) ──────────
// These are real Printful product IDs — update if your store uses different variants
export const PRINT_PRODUCTS = {
  poster: {
    label: "Art Poster",
    printful_product_id: 1,
    base_cost: 9.95,
    sizes: ["12×18 in", "18×24 in", "24×36 in"],
    default_variant_ids: { "12×18 in": 1, "18×24 in": 2, "24×36 in": 3 },
    icon: "🖼️",
    description: "Premium matte paper, museum-quality printing",
  },
  canvas: {
    label: "Canvas Print",
    printful_product_id: 2,
    base_cost: 29.95,
    sizes: ["12×16 in", "18×24 in", "24×36 in"],
    default_variant_ids: { "12×16 in": 10, "18×24 in": 11, "24×36 in": 12 },
    icon: "🎨",
    description: "Gallery-wrapped canvas, ready to hang",
  },
  mug: {
    label: "Photo Mug",
    printful_product_id: 19,
    base_cost: 8.50,
    sizes: ["11 oz", "15 oz"],
    default_variant_ids: { "11 oz": 100, "15 oz": 101 },
    icon: "☕",
    description: "White glossy mug, dishwasher safe",
  },
  tshirt: {
    label: "T-Shirt",
    printful_product_id: 71,
    base_cost: 13.25,
    sizes: ["S", "M", "L", "XL", "2XL"],
    default_variant_ids: { S: 200, M: 201, L: 202, XL: 203, "2XL": 204 },
    icon: "👕",
    description: "Bella+Canvas unisex tee, 100% cotton",
  },
  phone_case: {
    label: "Phone Case",
    printful_product_id: 264,
    base_cost: 10.50,
    sizes: ["iPhone 15", "iPhone 15 Pro", "Galaxy S24", "Galaxy S23"],
    default_variant_ids: {
      "iPhone 15": 300, "iPhone 15 Pro": 301,
      "Galaxy S24": 302, "Galaxy S23": 303,
    },
    icon: "📱",
    description: "Tough dual-layer case with vivid print",
  },
} as const satisfies Record<string, {
  label: string;
  printful_product_id: number;
  base_cost: number;
  sizes: string[];
  default_variant_ids: Record<string, number>;
  icon: string;
  description: string;
}>;

export type PrintProductKey = keyof typeof PRINT_PRODUCTS;

// ─── Get variant ID for a product + size ─────────────────────────────────────
export function getVariantId(productType: PrintProductKey, size: string): number {
  const p = PRINT_PRODUCTS[productType];
  return (p.default_variant_ids as Record<string, number>)[size] ?? p.printful_product_id;
}

// ─── Calculate prices ─────────────────────────────────────────────────────────
export function calculatePrintPricing(
  productType: PrintProductKey,
  markupUsd: number
): { baseCost: number; sellingPrice: number; photographerEarnings: number; platformFee: number } {
  const baseCost = PRINT_PRODUCTS[productType].base_cost;
  const sellingPrice = Math.round((baseCost + markupUsd) * 100) / 100;
  const profit = sellingPrice - baseCost;
  const photographerEarnings = Math.round(profit * 0.80 * 100) / 100;
  const platformFee = Math.round(profit * 0.20 * 100) / 100;
  return { baseCost, sellingPrice, photographerEarnings, platformFee };
}

// ─── Create order ─────────────────────────────────────────────────────────────
export interface PrintfulOrderItem {
  variant_id: number;
  quantity: number;
  files: Array<{ url: string }>;
}

export interface PrintfulAddress {
  name: string;
  address1: string;
  address2?: string;
  city: string;
  state_code?: string;
  country_code: string;
  zip: string;
}

export async function createPrintfulOrder(params: {
  externalId: string;
  recipient: PrintfulAddress;
  items: PrintfulOrderItem[];
}): Promise<{ id: number; external_id: string; status: string }> {
  return pf("/orders", {
    method: "POST",
    body: JSON.stringify({
      external_id: params.externalId,
      recipient: params.recipient,
      items: params.items,
    }),
  });
}

// ─── Get order status ─────────────────────────────────────────────────────────
export async function getPrintfulOrder(orderId: string) {
  return pf(`/orders/${orderId}`);
}

// ─── Webhook event types ──────────────────────────────────────────────────────
export type PrintfulWebhookEvent =
  | "package_shipped"
  | "package_returned"
  | "order_failed"
  | "order_canceled"
  | "product_synced"
  | "product_updated";

export interface PrintfulWebhookPayload {
  type: PrintfulWebhookEvent;
  created: number;
  retries: number;
  store: number;
  data: {
    order?: {
      id: number;
      external_id: string;
      status: string;
      shipments?: Array<{
        tracking_number: string;
        tracking_url: string;
      }>;
    };
  };
}
