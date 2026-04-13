# PixelsBee — Developer Documentation

A full-stack wildlife photography marketplace built with Next.js 16, Supabase, Stripe, and Printful. Photographers upload and license wildlife photos, clients commission custom shoots, readers engage with editorial content, and buyers order physical prints — all under one platform.

---

## Table of Contents

1. [Tech Stack](#1-tech-stack)
2. [Repository Structure](#2-repository-structure)
3. [Local Development Setup](#3-local-development-setup)
4. [Environment Variables](#4-environment-variables)
5. [Database Schema](#5-database-schema)
6. [Authentication & Roles](#6-authentication--roles)
7. [Supabase Client Patterns](#7-supabase-client-patterns)
8. [Page & Route Reference](#8-page--route-reference)
9. [API Routes](#9-api-routes)
10. [Stripe Integration](#10-stripe-integration)
11. [Printful Integration](#11-printful-integration)
12. [Revenue Model](#12-revenue-model)
13. [Admin Panel](#13-admin-panel)
14. [Key Architectural Patterns](#14-key-architectural-patterns)
15. [Common Gotchas](#15-common-gotchas)

---

## 1. Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 16.2.2 |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS v4 | 4.x |
| Database & Auth | Supabase | `@supabase/ssr` 0.10, `@supabase/supabase-js` 2.x |
| Payments | Stripe | 22.x (API `2025-03-31.basil`) |
| Print Fulfillment | Printful REST API | v2 (direct fetch, no SDK) |
| Rich Text Editor | Tiptap | 3.22.x |
| Icons | Lucide React | 1.7.x |
| Runtime | React 19 / Node.js | — |

### Critical version notes

- **Next.js 16** — Uses `proxy.ts` instead of `middleware.ts`. Dynamic route params are typed as `Promise<{id: string}>` and must be `await`ed. See [Section 14](#14-key-architectural-patterns).
- **Tailwind CSS v4** — Import syntax is `@import "tailwindcss"` in `globals.css`, NOT `@tailwind base/components/utilities`.
- **Tiptap 3.x** — `BubbleMenu` is not exported from `@tiptap/react` in this version. Use `@tiptap/html` for server-side HTML generation via `generateHTML()`.
- **Stripe 22.x** — API version string must match exactly; use `"2025-03-31.basil"` on the server (`src/lib/stripe.ts`) and `"2024-06-20" as never` in API route one-off clients.

---

## 2. Repository Structure

```
pixelsbee-v2/
├── src/
│   ├── app/                        # Next.js App Router pages & API routes
│   │   ├── (auth)/                 # Auth group layout (login, signup)
│   │   ├── admin/                  # Admin panel (protected, role=admin)
│   │   ├── api/                    # API route handlers
│   │   │   ├── admin/              # Admin mutation endpoints
│   │   │   ├── download/[photoId]/ # Signed download URL generation
│   │   │   ├── projects/           # Project & bid mutations
│   │   │   ├── stripe/             # Payment intents & webhook
│   │   │   └── webhooks/printful/  # Printful fulfillment events
│   │   ├── articles/               # Blog / editorial
│   │   ├── checkout/               # License purchase checkout
│   │   ├── dashboard/              # Per-role dashboards
│   │   ├── photographers/[username]/ # Public photographer profile
│   │   ├── photos/[id]/            # Photo detail + buy + print
│   │   ├── print-checkout/         # Print order checkout
│   │   ├── projects/               # Wildlife project marketplace
│   │   ├── upload/                 # Photographer photo upload
│   │   ├── globals.css
│   │   ├── layout.tsx              # Root layout
│   │   └── page.tsx                # Homepage
│   ├── components/
│   │   ├── admin/AdminSidebar.tsx
│   │   ├── auth/                   # ProtectedRoute, RoleGuard
│   │   ├── editor/                 # Tiptap ArticleEditor, PhotoPickerModal
│   │   └── print/PrintOrderPanel.tsx
│   ├── context/AuthContext.tsx
│   ├── lib/
│   │   ├── printful.ts             # Printful REST wrapper + product catalog
│   │   ├── stripe.ts               # Stripe server instance + client promise
│   │   └── supabase/
│   │       ├── admin.ts            # Service-role client (server only)
│   │       ├── client.ts           # Browser client
│   │       └── server.ts           # Server component / Route Handler client
│   ├── proxy.ts                    # Next.js 16 middleware equivalent
│   └── types/database.ts           # All TypeScript types for DB entities
├── supabase/migrations/            # Ordered SQL migrations (apply in sequence)
│   ├── 001_profiles.sql
│   ├── 002_profile_trigger.sql
│   ├── 003_profile_extensions.sql
│   ├── 004_photos_and_storage.sql
│   ├── 005_demo_accounts.sql
│   ├── 006_purchases.sql
│   ├── 007_projects.sql
│   ├── 008_articles.sql
│   ├── 009_print_orders.sql
│   ├── 010_admin.sql
│   └── 011_admin_extras.sql
├── .env.local                      # Local secrets (never commit)
├── next.config.ts
└── package.json
```

---

## 3. Local Development Setup

### Prerequisites

- Node.js 20+
- A Supabase project (free tier works)
- Stripe account (test mode)
- Printful account + store (optional for local dev)

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Copy and fill in environment variables
cp .env.local.example .env.local   # or create manually — see Section 4

# 3. Apply database migrations
#    Go to Supabase Dashboard → SQL Editor
#    Run each file in supabase/migrations/ IN ORDER (001 → 011)

# 4. Configure Supabase Storage
#    Create two buckets in Supabase Dashboard → Storage:
#      - "photos"           (public)   — preview images
#      - "photos-original"  (private)  — full-resolution originals

# 5. Start the dev server
npm run dev

# 6. (Optional) Forward Stripe webhooks locally
stripe listen --forward-to localhost:3000/api/stripe/webhook
# Copy the printed webhook secret into STRIPE_WEBHOOK_SECRET in .env.local
```

### Storage bucket policies

**`photos` (public previews)**
```sql
-- Allow public read
CREATE POLICY "public_read" ON storage.objects FOR SELECT USING (bucket_id = 'photos');
-- Allow authenticated upload
CREATE POLICY "auth_upload" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'photos' AND auth.role() = 'authenticated');
```

**`photos-original` (private originals)**
```sql
-- Only the owner or service role can read
CREATE POLICY "owner_or_service" ON storage.objects FOR SELECT
  USING (bucket_id = 'photos-original' AND auth.uid()::text = (storage.foldername(name))[1]);
```

---

## 4. Environment Variables

```bash
# ── Supabase ─────────────────────────────────────────────────────────────────
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>           # safe to expose
SUPABASE_SERVICE_ROLE_KEY=<service role key>        # NEVER expose publicly

# ── App ──────────────────────────────────────────────────────────────────────
NEXT_PUBLIC_SITE_URL=http://localhost:3000          # used for auth redirects

# ── Stripe ───────────────────────────────────────────────────────────────────
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...                    # from `stripe listen` or dashboard

# ── Printful ─────────────────────────────────────────────────────────────────
PRINTFUL_API_KEY=<api key>
PRINTFUL_STORE_ID=<store id>
```

> The `SUPABASE_SERVICE_ROLE_KEY` bypasses all Row Level Security. It is only imported in `src/lib/supabase/admin.ts` and used exclusively in Server Components and Route Handlers. Never import `admin.ts` from a `"use client"` file.

---

## 5. Database Schema

Migrations must be applied in order. Below is a summary of each table.

### `profiles` (001, 002, 003)

Extends `auth.users` 1-to-1. Created automatically via a trigger on `auth.users` insert.

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | = `auth.users.id` |
| `role` | TEXT | `buyer` \| `photographer` \| `admin` |
| `status` | TEXT | `active` \| `pending` \| `banned` |
| `full_name`, `bio`, `location` | TEXT | — |
| `avatar_url`, `cover_url` | TEXT | Supabase Storage URLs |
| `species_tags` | TEXT[] | Photographer specialties |
| `gear_list` | TEXT | Free text |
| `total_sales`, `total_earnings` | INTEGER / DECIMAL | Denormalised counters |
| `followers_count`, `following_count`, `rating` | — | Denormalised |
| `awards`, `publications` | TEXT[] | — |
| `instagram_url`, `twitter_url`, `website_url` | TEXT | — |
| `rejection_reason` | TEXT | Set by admin on reject/ban |

**RLS:** Public read. Users update only their own row. Admins can update any row (via service role in practice).

**Trigger (`002`):** `handle_new_user()` — fires `AFTER INSERT ON auth.users`, creates a `profiles` row with `role` from `raw_user_meta_data.role`.

**Extensions (`003`):** Adds `username`, `cover_url`, `followers_count`, `following_count`, `rating`, `awards`, `publications`, social URLs.

---

### `photos` (004, 009, 010)

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | — |
| `photographer_id` | UUID FK → auth.users | — |
| `status` | TEXT | `pending` \| `approved` \| `rejected` |
| `preview_path` | TEXT | Path within `photos` storage bucket |
| `original_path` | TEXT | Path within `photos-original` bucket |
| `species_tags` | TEXT[] | — |
| `license_personal/editorial/commercial/exclusive` | BOOLEAN | Toggle per license type |
| `price_personal/editorial/commercial/exclusive` | NUMERIC | USD, nullable if disabled |
| `is_exclusive_sold` | BOOLEAN | Set to true after exclusive purchase |
| `rejection_reason` | TEXT | — |
| `print_enabled` | BOOLEAN | Added in `009` |
| `print_products` | JSONB | `{ "poster": 15, "canvas": 25, … }` — photographer markup per product in USD |
| `featured` | BOOLEAN | Added in `010`, shown on homepage |
| `views_count`, `likes_count`, `downloads_count` | INTEGER | — |

**RLS:** Approved photos are public. Photographers manage their own. Admin uses service role.

---

### `purchases` (006, 010)

Created by the Stripe webhook on `payment_intent.succeeded`.

| Column | Type | Notes |
|--------|------|-------|
| `buyer_id` | UUID FK | — |
| `photo_id` | UUID FK | — |
| `license_type` | TEXT | `personal` \| `editorial` \| `commercial` \| `exclusive` |
| `amount_paid` | NUMERIC | USD |
| `photographer_earnings` | NUMERIC | `amount_paid × 0.85` |
| `platform_fee` | NUMERIC | `amount_paid × 0.15` |
| `stripe_payment_intent` | TEXT UNIQUE | — |
| `refunded` | BOOLEAN | Added `010` |
| `refund_amount`, `stripe_refund_id` | — | Added `010` |

---

### `projects` (007, 011)

Wildlife commission marketplace.

| Column | Type | Notes |
|--------|------|-------|
| `client_id` | UUID FK | — |
| `status` | TEXT | `open` \| `in_progress` \| `completed` \| `cancelled` \| `refunded` |
| `budget_min`, `budget_max` | NUMERIC | — |
| `selected_photographer_id` | UUID FK | Set when a bid is accepted |
| `escrow_amount` | NUMERIC | Actual escrowed amount |
| `escrow_payment_intent` | TEXT | Stripe PI ID with `capture_method: manual` |
| `bids_count` | INTEGER | Maintained by trigger |
| `admin_note` | TEXT | Added `011`, set by admin on dispute resolution |

### `project_bids` (007)

| Column | Type | Notes |
|--------|------|-------|
| `project_id` | UUID FK | — |
| `photographer_id` | UUID FK | — |
| `proposed_amount` | NUMERIC | — |
| `status` | TEXT | `pending` \| `accepted` \| `rejected` |
| `timeline_days` | INTEGER | — |

---

### `articles` (008, 010)

| Column | Type | Notes |
|--------|------|-------|
| `author_id` | UUID FK | Must be `role = photographer` |
| `slug` | TEXT UNIQUE | URL-safe identifier |
| `article_type` | TEXT | `guide` \| `story` \| `technique` \| `gear` \| `conservation` \| `news` |
| `content` | JSONB | Tiptap ProseMirror JSON document |
| `status` | TEXT | `draft` \| `published` |
| `featured` | BOOLEAN | Added `010` |
| `like_count` | INTEGER | Maintained by trigger |

### `article_likes`, `article_comments` (008)

Like/comment tables. `article_likes` has a unique constraint on `(article_id, user_id)`. `like_count` on `articles` is synced via trigger.

---

### `print_orders` (009, 010)

| Column | Type | Notes |
|--------|------|-------|
| `product_type` | TEXT | `poster` \| `canvas` \| `mug` \| `tshirt` \| `phone_case` |
| `status` | TEXT | `pending_payment` → `paid` → `pending_fulfillment` → `printing` → `shipped` → `delivered` |
| `printful_order_id` | TEXT | Returned by Printful on order creation |
| `printful_external_id` | TEXT | `pb-print-<stripe_pi_id>` |
| `selling_price` | NUMERIC | What the buyer paid |
| `printful_cost` | NUMERIC | Printful's base cost |
| `photographer_earnings` | NUMERIC | `(selling_price - printful_cost) × 0.80` |
| `platform_fee` | NUMERIC | `(selling_price - printful_cost) × 0.20` |
| `shipping_*` | TEXT | Full shipping address embedded |
| `stripe_payment_intent` | TEXT UNIQUE | — |
| `refunded`, `refund_amount`, `stripe_refund_id` | — | Added `010` |

---

### `platform_settings` (010)

Key-value store for admin-configurable settings. Protected by `USING (false)` RLS — only service role can read/write.

| Key | Default | Description |
|-----|---------|-------------|
| `license_commission_pct` | `15` | Platform cut on license sales (%) |
| `print_commission_pct` | `20` | Platform cut on print profit (%) |
| `project_commission_pct` | `15` | Platform cut on project payments (%) |
| `featured_photo_slots` | `8` | Homepage featured photo count |
| `featured_article_slots` | `3` | Homepage featured article count |
| `auto_approve_photos` | `false` | Skip admin review for new photos |
| `max_upload_mb` | `100` | Maximum upload size |
| `support_email` | `support@pixelsbee.com` | — |

---

## 6. Authentication & Roles

Authentication is handled entirely by Supabase Auth. The `profiles` table mirrors `auth.users` 1-to-1.

### Roles

| Role | Access |
|------|--------|
| `buyer` | Browse, purchase licenses, commission projects, order prints |
| `photographer` | All buyer access + upload photos, write articles, bid on projects, sell prints |
| `admin` | All access + `/admin` panel, approve/reject photographers and photos, manage settings |

### Photographer status flow

```
signup (role=photographer) → status: "pending"
                            ↓
               Admin approves → status: "active"
               Admin rejects  → status: "rejected"
               Admin bans     → status: "banned"
```

Photographers with `status !== "active"` cannot upload photos or bid on projects.

### Auth flow

1. Signup → `supabase.auth.signUp()` with `options.data.role` set to `buyer` or `photographer`
2. `002_profile_trigger.sql` creates the `profiles` row automatically
3. Email confirmation redirect → `/auth/callback` (Route Handler that exchanges the code for a session)
4. Session is stored in cookies. `src/proxy.ts` refreshes the session on every request.

### Protecting routes

**Server Components / Layouts:**
```typescript
const supabase = await createClient();
const { data: { user } } = await supabase.auth.getUser();
if (!user) redirect("/login?next=/protected-path");

const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
if (profile?.role !== "admin") redirect("/");
```

**Client Components:**
Use `AuthContext` (`src/context/AuthContext.tsx`) or the `RoleGuard` / `ProtectedRoute` components.

---

## 7. Supabase Client Patterns

There are three distinct Supabase client factories. Using the wrong one is a common bug.

### `src/lib/supabase/client.ts` — Browser client

```typescript
import { createClient } from "@/lib/supabase/client";
const supabase = createClient();
```

Use in `"use client"` components. Uses the anon key. Respects RLS based on the logged-in user's session.

### `src/lib/supabase/server.ts` — Server client

```typescript
import { createClient } from "@/lib/supabase/server";
const supabase = await createClient();  // note: async
```

Use in Server Components, Route Handlers, and Server Actions. Reads cookies to identify the current user. Respects RLS.

### `src/lib/supabase/admin.ts` — Service role client

```typescript
import { createAdminClient } from "@/lib/supabase/admin";
const admin = createAdminClient();  // synchronous
```

Use **only on the server**. Bypasses all RLS. Required for:
- Admin panel data fetches
- Badge counts in `admin/layout.tsx`
- Stripe webhook inserts (bypasses buyer-only insert policies)
- `platform_settings` reads/writes

> Never import `admin.ts` in a `"use client"` file. The service role key would be leaked to the browser bundle.

---

## 8. Page & Route Reference

### Public pages

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | `app/page.tsx` | Homepage — hero, featured photos, featured photographers |
| `/photos/[id]` | `PhotoDetailClient.tsx` | Photo detail, license picker, print panel |
| `/photographers/[username]` | `ProfileClient.tsx` | Photographer public portfolio |
| `/articles` | `ArticlesClient.tsx` | Article feed with type filter and search |
| `/articles/[slug]` | `ArticleDetailClient.tsx` | Full article with likes, comments, related |
| `/projects` | `ProjectsClient.tsx` | Browse open project commissions |
| `/projects/[id]` | `ProjectDetailClient.tsx` | Project detail + bid form |
| `/login` | `(auth)/login/page.tsx` | — |
| `/signup` | `(auth)/signup/page.tsx` | Role selection (buyer / photographer) |

### Authenticated pages

| Route | Role | Description |
|-------|------|-------------|
| `/upload` | photographer | Upload photo with license config and print setup |
| `/checkout` | buyer | Stripe PaymentElement for license purchase |
| `/purchase-success` | buyer | Post-payment confirmation |
| `/print-checkout` | buyer | 2-step: shipping → Stripe payment for print order |
| `/print-success` | buyer | Print order confirmation with fulfillment timeline |
| `/dashboard/photographer/projects` | photographer | Active jobs + bid history |
| `/dashboard/photographer/print-sales` | photographer | Print earnings dashboard |
| `/dashboard/client/projects` | buyer | Review bids, approve delivery, raise disputes |
| `/dashboard/purchases` | buyer | License download history |
| `/articles/write` | photographer | Write article with Tiptap editor |
| `/articles/[slug]/edit` | photographer (author) | Edit own article |
| `/projects/post` | buyer | Post a new project commission |

### Admin pages (role = admin)

| Route | Description |
|-------|-------------|
| `/admin` | Overview — stats, revenue chart, recent activity |
| `/admin/photographers` | Approve / reject / ban photographers |
| `/admin/photos` | Review photo queue; feature/unfeature |
| `/admin/orders` | All orders with refund capability |
| `/admin/projects` | Dispute resolution |
| `/admin/articles` | Feature / remove articles |
| `/admin/revenue` | 12-month revenue chart + CSV export |
| `/admin/settings` | Edit `platform_settings` values |

---

## 9. API Routes

All API routes are in `src/app/api/`. Route Handlers use `await createClient()` for auth checks and `createAdminClient()` for privileged writes.

### Stripe

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/stripe/create-payment-intent` | Creates PI for license purchase. Validates photo availability, checks for duplicate purchase, embeds metadata for webhook. |
| POST | `/api/stripe/create-print-payment-intent` | Creates PI for print order. Reads stored `print_products` markup, calculates pricing, embeds full shipping address in metadata. |
| POST | `/api/stripe/create-escrow-intent` | Creates PI with `capture_method: manual` for project escrow. |
| POST | `/api/stripe/webhook` | Stripe webhook handler. Routes `payment_intent.succeeded` by `pi.metadata.type`. |

### Printful

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/webhooks/printful` | Handles `package_shipped` (updates status + tracking), `order_failed`, `order_canceled`. |

### Download

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/download/[photoId]` | Verifies buyer has a valid purchase, generates a 1-hour signed URL for `photos-original` bucket. |

### Projects

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/projects/bid` | Submit a bid (photographer only, `status=active`). |
| POST | `/api/projects/[id]/accept-bid` | Accept a bid → project `in_progress`, other bids `rejected`. |
| POST | `/api/projects/[id]/deliver` | Mark delivered (assigned photographer only). |
| POST | `/api/projects/[id]/approve` | Client approves delivery → `completed`. |
| POST | `/api/projects/[id]/dispute` | Flag dispute → `cancelled` (triggers admin review). |

### Admin

All admin routes check `profile.role === "admin"` using the regular session client, then use `createAdminClient()` for the mutation.

| Method | Path | Description |
|--------|------|-------------|
| PATCH | `/api/admin/photographers/[id]` | `action`: `approve` / `reject` / `ban` / `unban` |
| PATCH | `/api/admin/photos/[id]` | `action`: `approve` / `reject` / `feature` / `unfeature` |
| PATCH | `/api/admin/articles/[id]` | `action`: `feature` / `unfeature` / `remove` |
| POST | `/api/admin/orders/[id]/refund` | Issues full or partial Stripe refund. `body: { type: "license" \| "print", amount?: number }` |
| POST | `/api/admin/projects/[id]/resolve` | `resolution`: `release_to_photographer` (captures escrow PI) or `refund_to_client` (cancels/refunds PI). |
| PATCH | `/api/admin/settings` | Upserts a single `platform_settings` row. `body: { key, value }` |

---

## 10. Stripe Integration

### Payment flows

#### License purchase

```
buyer selects license
  → POST /api/stripe/create-payment-intent
      → validates photo, checks no duplicate, creates PI with metadata
  → browser renders Stripe PaymentElement (/checkout)
  → buyer submits card
  → Stripe fires payment_intent.succeeded webhook
  → POST /api/stripe/webhook
      → inserts into purchases
      → if exclusive: sets photos.is_exclusive_sold = true
```

#### Print order

```
buyer selects product + size
  → enters shipping address (/print-checkout, step 1)
  → POST /api/stripe/create-print-payment-intent
      → reads stored markup from photos.print_products
      → embeds full shipping address in PI metadata
  → browser renders Stripe PaymentElement (step 2)
  → Stripe fires payment_intent.succeeded webhook
  → POST /api/stripe/webhook
      → inserts into print_orders (status: "paid")
      → generates 1-hour signed URL for original photo
      → calls createPrintfulOrder()
      → updates print_orders.printful_order_id, status: "pending_fulfillment"
```

#### Project escrow

```
client accepts bid
  → POST /api/stripe/create-escrow-intent  (capture_method: "manual")
  → client pays → PI is authorised but not captured
  → on delivery approval → stripe.paymentIntents.capture()
  → on dispute → admin resolves via /api/admin/projects/[id]/resolve
```

### Webhook idempotency

The webhook checks for duplicate inserts using `.message.includes("duplicate")` on the Supabase error. The `stripe_payment_intent` column has a `UNIQUE` constraint on both `purchases` and `print_orders`, so replayed events are safe.

### Local webhook forwarding

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the `whsec_...` secret printed to the terminal into `STRIPE_WEBHOOK_SECRET`.

---

## 11. Printful Integration

Printful is integrated via direct REST API calls — no npm SDK. All logic lives in `src/lib/printful.ts`.

### Product catalog

Defined as a static `PRINT_PRODUCTS` constant with real Printful product IDs, base costs, sizes, and variant ID mappings:

```typescript
poster:      product_id: 1,  base_cost: $9.95
canvas:      product_id: 2,  base_cost: $29.95
mug:         product_id: 19, base_cost: $8.50
tshirt:      product_id: 71, base_cost: $13.25
phone_case:  product_id: 264, base_cost: $10.50
```

> The `default_variant_ids` are placeholder values. Update them with real variant IDs from your Printful store's product sync dashboard before going to production.

### Photographer markup

When a photographer enables print on a photo (`/upload`), they set a per-product markup in USD. This is stored in `photos.print_products` as a JSONB object: `{ "poster": 15, "canvas": 25 }`. Only products with a key present are offered for that photo.

### Pricing formula

```
sellingPrice = base_cost + markup
profit       = sellingPrice - base_cost = markup
photographerEarnings = profit × 0.80
platformFee          = profit × 0.20
```

### Order lifecycle

```
print_orders.status flow:
  pending_payment → paid → pending_fulfillment → printing → shipped → delivered
                                    ↑                          ↑
                              (Stripe webhook)          (Printful webhook)
```

### Printful webhook setup

Register `https://yourdomain.com/api/webhooks/printful` in your Printful store settings for the following events:
- `package_shipped`
- `order_failed`
- `order_canceled`

---

## 12. Revenue Model

| Stream | Buyer pays | Photographer gets | Platform gets |
|--------|-----------|-------------------|---------------|
| License sale | Listed price | 85% | 15% |
| Print order | `base_cost + markup` | 80% of markup | 20% of markup |
| Project commission | Agreed budget | Agreed budget (minus escrow fee) | 15% on capture |

All percentages are configurable via `/admin/settings` → `platform_settings`, but the hardcoded calculations in the webhook and API routes currently use the defaults. Updating a setting in the dashboard does not automatically change the code — you would need to read `platform_settings` at payment-intent creation time and embed the rate in the PI metadata.

---

## 13. Admin Panel

All admin pages are under `/admin`, wrapped by `src/app/admin/layout.tsx` which:

1. Verifies the session with the regular client
2. Checks `profile.role === "admin"` — redirects to `/` if not
3. Fetches badge counts with the service role client (bypasses RLS)
4. Renders `AdminSidebar` (client component) + page content

### Sidebar badges

| Badge | Source |
|-------|--------|
| Photographers | `profiles` where `role=photographer AND status=pending` |
| Photos | `photos` where `status=pending` |
| Projects | `projects` where `status=cancelled` (disputes) |

### Admin pages are client components

Because they need interactivity (filters, modals, action buttons), all admin sub-pages are `"use client"` components that call the `createClient()` browser client for reads and `fetch()` to the admin API routes for writes. This is intentional — the security check happens in the API route, not the page.

---

## 14. Key Architectural Patterns

### Next.js 16 — async params

Route params are `Promise`-wrapped and must be awaited:

```typescript
// ✅ Correct
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
}

// ❌ Wrong — params is not a plain object in Next.js 16
export default async function Page({ params }: { params: { id: string } }) {
  const { id } = params;  // runtime error
}
```

### Next.js 16 — proxy instead of middleware

The session refresh logic lives in `src/proxy.ts`, not `middleware.ts`. The exported `config.matcher` works identically.

### Server/Client component split

Pages that need both server-fetched data and client interactivity use the pattern:

```typescript
// app/foo/page.tsx — Server Component
export default async function FooPage() {
  const data = await fetchFromSupabase();
  return <FooClient initialData={data} />;
}

// app/foo/FooClient.tsx — "use client"
"use client";
export default function FooClient({ initialData }) { ... }
```

### Supabase joined table types

Supabase returns joined relations as arrays internally but typed as objects. Cast through `unknown` to avoid TS errors:

```typescript
const title = (photo.photographer as unknown as { full_name: string } | null)?.full_name;
```

Or define the shape explicitly on the query result type.

### Tiptap content storage and rendering

- **Storage:** `content` column is JSONB. The editor saves ProseMirror JSON via `editor.getJSON()`.
- **Server-side rendering:** `generateHTML(content, extensions)` from `@tiptap/html` converts JSON to HTML string for SEO / non-JS rendering.
- **Photo insertion in articles:** The editor listens for a custom DOM event `pixelsbee:insert-photo`. `PhotoPickerModal` dispatches this event with a photo URL, which the editor handles to insert an `<img>` node.

### Print checkout — shipping in metadata

All shipping fields are embedded directly in the Stripe PaymentIntent `metadata` object (max 50 keys, 500 chars each). This avoids any server-side session storage and makes the webhook fully self-contained.

---

## 15. Common Gotchas

### 1. `createClient()` is async on the server, sync on the client

```typescript
// Server (Route Handler, Server Component)
const supabase = await createClient();

// Client ("use client" component)
const supabase = createClient();  // no await
```

### 2. `platform_settings` requires service role

The table has `CREATE POLICY "settings_deny_all" ON platform_settings FOR ALL USING (false)`. Any direct read/write must use `createAdminClient()`. The settings page routes through `/api/admin/settings` for this reason.

### 3. Printful variant IDs are placeholders

The variant IDs in `PRINT_PRODUCTS.default_variant_ids` are synthetic placeholders. Before processing real orders, sync your products in the Printful dashboard and update these IDs to match your store's actual variant IDs.

### 4. Stripe webhook must receive raw body

The webhook route reads the raw request body with `await request.text()` before passing it to `stripe.webhooks.constructEvent()`. Do not use `request.json()` — it will break signature verification.

### 5. Exclusive photos

Once an exclusive license is sold, `photos.is_exclusive_sold` is set to `true` in the webhook. The payment-intent creation route checks this and returns a 409 to prevent double-selling. The photo detail page should also hide the exclusive option when this flag is true.

### 6. Photographer approval gate

Photographer-only actions (upload, bid, write article) should check both `role === "photographer"` AND `status === "active"`. A photographer can be registered but still `pending` or `banned`.

### 7. Tiptap `setContent` signature

```typescript
// ✅ Correct
editor.commands.setContent(content, { emitUpdate: false });

// ❌ Wrong — `false` is not a valid second argument in Tiptap 3.x
editor.commands.setContent(content, false);
```

### 8. Tailwind v4 import

```css
/* ✅ globals.css */
@import "tailwindcss";

/* ❌ Won't work in Tailwind v4 */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### 9. Remote image domains

`next.config.ts` only whitelists `images.unsplash.com`. Add your Supabase storage hostname to `remotePatterns` if you render `<Image>` components with Supabase URLs:

```typescript
{
  protocol: "https",
  hostname: "<project>.supabase.co",
}
```

### 10. Admin client throws on missing env

`createAdminClient()` throws if `SUPABASE_SERVICE_ROLE_KEY` is not set. In local dev this will crash any admin page until the key is added to `.env.local`.
