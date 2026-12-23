# SPEC.md — NFC Google Review Stand MVP

> **Status**: FINALIZED (approved by user)
> **Scope**: Testing phase for 3–5 pilot brands

## Vision

A minimal, reliable MVP for an NFC Google review stand business. Each physical stand (and printed QR) points to a unique 6-character redirect link that records the tap and routes the customer either directly to the brand's Google review page or to a shared mobile-first brand profile page. A single password-protected admin manages brands, downloads QR codes, and views per-brand analytics in `Asia/Kolkata` (IST) time.

## Tech Stack

- **Framework**: Next.js (App Router), TypeScript
- **Styling**: Tailwind CSS
- **Database**: MongoDB Atlas via Mongoose (serverless cached connection)
- **Validation**: Zod (server-side validation for all mutations)
- **ID Generation**: `nanoid` (`customAlphabet('23456789abcdefghjkmnpqrstuvwxyz', 6)`)
- **Auth**: Single-user env password (`ADMIN_PASSWORD`) + signed `httpOnly` cookie (`SESSION_SECRET`, HMAC-SHA256 via `jose` or Web Crypto)
- **QR Code**: `qrcode` (client/server PNG/SVG generation for download)
- **Charts**: `recharts` (lightweight daily tap chart & NFC vs QR breakdown)

## Functional Requirements

### 1. Admin Auth (Single User)
- Login via `POST /api/admin/login` using `ADMIN_PASSWORD` env var (constant-time comparison).
- On success, issue a signed `httpOnly`, `SameSite=Lax`, `Secure` (in production) session cookie signed with `SESSION_SECRET`.
- Logout via `POST /api/admin/logout` clears the cookie.
- Protect all `/admin/**` pages (except `/admin/login`) and all `/api/admin/**` routes (except `/api/admin/login`) on the server.

### 2. Brand ID & Lifecycle
- Generate a random 6-character `publicId` using `nanoid` alphabet `23456789abcdefghjkmnpqrstuvwxyz`.
- Store `publicId` with a MongoDB `unique` index; retry up to 5 times on duplicate-key error (`11000`).
- `publicId` is immutable and never reused. **Do not provide a delete endpoint** — pause brands (`status: "paused"`) instead.

### 3. Admin Brand Management
- **Brand list** (`/admin`): table/cards showing `name`, `status`, total NFC/QR taps, `review_click` count, taps today (IST), and last tap timestamp (IST).
- **Add/Edit brand form** (`/admin/brands/new`, `/admin/brands/[publicId]/edit`):
  - Required: `name`, `phone`, `whatsapp`, `googleReviewUrl`
  - Optional: `logoUrl`, `instagramUrl`, `email`, `address`, `themeColor`, `standPlacement`
  - Settings: `mode` (`direct` | `profile`), `status` (`active` | `paused`)
- **Post-save share panel**: Brand page URL (`/b/[publicId]`), NFC URL (`/r/[publicId]?s=nfc`), QR URL (`/r/[publicId]?s=qr`) with copy buttons and a downloadable QR code (encoding the QR URL).

### 4. Brand Analytics (`/admin/brands/[publicId]`)
- Strictly scoped by `brandId` (no cross-brand data leakage).
- Daily tap chart (dates bucketed and displayed in `Asia/Kolkata`).
- Clicks per button (`review_click`, `save_contact`, `call_click`, `whatsapp_click`, `instagram_click`, `page_view`).
- NFC vs QR tap breakdown.
- Recent events list (type, source, deviceType, IST timestamp).

### 5. Public Routes
- **`GET /r/[id]?s=nfc|qr`**:
  - Look up brand by `publicId`. Unknown or `paused` brand → render/redirect to friendly unavailable page (`/unavailable`).
  - Record a `tap` event asynchronously/safely (never block the redirect if tracking fails).
  - Return HTTP **302** redirect: `mode === "direct"` → `googleReviewUrl`; `mode === "profile"` → `/b/[id]`.
- **`GET /b/[id]`**:
  - Unknown or `paused` brand → friendly unavailable UI.
  - One shared mobile-first template displaying: logo (if present), name, **"Rate us on Google"** (always visible to everyone), Save Contact (`.vcf` download via `/api/b/[id]/vcard`), Call (`tel:`), WhatsApp (`https://wa.me/...`), and Instagram (hidden when empty).
  - Record `page_view` and button clicks (`review_click`, `save_contact`, `call_click`, `whatsapp_click`, `instagram_click`) without ever blocking the user action.

### 6. Event Tracking
- Collections: `brands`, `events`.
- `events` fields: `brandId` (`ObjectId` ref `Brand`), `type`, `source` (`nfc` | `qr` | `direct` | `unknown`), `deviceType` (`mobile` | `tablet` | `desktop` | `unknown`), `createdAt`.
- Event types: `tap`, `page_view`, `review_click`, `save_contact`, `call_click`, `whatsapp_click`, `instagram_click`.
- Compound index on `{ brandId: 1, createdAt: -1 }`.
- Ignore known bots and link-preview crawlers (User-Agent regex filter).
- Deduplicate repeat `tap` events from the same anonymous visitor cookie (`gr_vid`) within **30 seconds** per brand.
- All tracking wrapped in `try/catch`; failures log server-side and never block redirects or button actions.
- All UI dates/times rendered in `Asia/Kolkata`.

### 7. Validation & Normalization
- Validate all inputs on the server with Zod.
- Allow **only `https://`** URLs for `googleReviewUrl`, `logoUrl`, and `instagramUrl`.
- Verify `googleReviewUrl` hostname belongs to a Google domain (e.g., `google.com`, `google.co.in`, `*.google.*`, `g.page`, `maps.app.goo.gl`, `goo.gl/maps`, `search.google.com`).
- Normalise Indian phone & WhatsApp numbers to E.164 `+91XXXXXXXXXX` (handling 10-digit, `0`-prefixed, `91`-prefixed, and `+91` inputs).

### 8. Environment Variables
- `MONGODB_URI`
- `ADMIN_PASSWORD`
- `SESSION_SECRET`
- `NEXT_PUBLIC_BASE_URL`

## Out of Scope (Explicitly Excluded)

- Payments, billing, subscriptions
- Brand-owner logins / multi-tenant RBAC
- Deleting brands or reusing `publicId` values
- Review gating (the Google review button is shown to everyone)
- Custom per-brand page templates

## Deliverables

- Working Next.js App Router codebase
- `.env.example`
- `README.md` with MongoDB Atlas setup, local run, and deployment steps
- Automated/scripted verification covering brand creation, `/r/[id]` 302 redirect, bot filtering, 30s deduplication, and tracking failure resilience
