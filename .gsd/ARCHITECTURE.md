# ARCHITECTURE.md — Planned Folder Structure & Data Flow

## Folder Structure

```text
googleReviewer/
├── .env.example
├── README.md
├── next.config.ts
├── tsconfig.json
├── package.json
├── middleware.ts                         # Edge-safe admin page/API guard (verifies cookie signature)
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout + Tailwind globals
│   │   ├── globals.css
│   │   ├── page.tsx                      # Minimal landing or redirect to /admin
│   │   ├── unavailable/
│   │   │   └── page.tsx                  # Friendly unavailable page (unknown/paused brand)
│   │   ├── r/
│   │   │   └── [id]/
│   │   │       └── route.ts              # GET 302 redirect + safe tap tracking + 30s dedup
│   │   ├── b/
│   │   │   └── [id]/
│   │   │       └── page.tsx              # Public mobile-first shared brand profile template
│   │   ├── admin/
│   │   │   ├── login/
│   │   │   │   └── page.tsx              # Password login form
│   │   │   ├── layout.tsx                # Server-side auth check + admin header/nav
│   │   │   ├── page.tsx                  # Brand list + summary KPIs (IST)
│   │   │   └── brands/
│   │   │       ├── new/
│   │   │       │   └── page.tsx          # Create brand form + post-save share panel
│   │   │       └── [publicId]/
│   │   │           ├── page.tsx          # Brand analytics page (charts + recent events)
│   │   │           └── edit/
│   │   │               └── page.tsx      # Edit brand form + share URLs & QR download
│   │   └── api/
│   │       ├── track/
│   │       │   └── route.ts              # Public POST event tracker (never fails UX)
│   │       ├── b/
│   │       │   └── [id]/
│   │       │       └── vcard/
│   │       │           └── route.ts      # GET .vcf download (tracks save_contact)
│   │       └── admin/
│   │           ├── login/
│   │           │   └── route.ts          # POST password check -> set httpOnly cookie
│   │           ├── logout/
│   │           │   └── route.ts          # POST clear session cookie
│   │           └── brands/
│   │               ├── route.ts          # GET list (with stats), POST create
│   │               └── [publicId]/
│   │                   ├── route.ts      # GET single, PATCH update (no DELETE)
│   │                   └── analytics/
│   │                       └── route.ts  # GET scoped analytics aggregations
│   ├── components/
│   │   ├── admin/
│   │   │   ├── BrandForm.tsx             # Shared create/edit brand form
│   │   │   ├── BrandShareCard.tsx        # Copyable Brand/NFC/QR URLs + downloadable QR
│   │   │   ├── BrandAnalyticsCharts.tsx  # Daily tap chart + NFC vs QR + button counts
│   │   │   ├── LogoutButton.tsx
│   │   │   └── CopyButton.tsx
│   │   └── public/
│   │       └── BrandProfileActions.tsx   # Client buttons with non-blocking click tracking
│   ├── lib/
│   │   ├── env.ts                        # Env var accessors with clear errors
│   │   ├── mongodb.ts                    # Serverless-safe cached Mongoose connection
│   │   ├── auth.ts                       # Sign/verify session token, cookie helpers
│   │   ├── id.ts                         # nanoid 6-char publicId generator
│   │   ├── validation.ts                 # Zod schemas (HTTPS, Google domain, +91 phone)
│   │   ├── tracking.ts                   # Bot regex, deviceType parser, dedup & safe log
│   │   ├── time.ts                       # Asia/Kolkata formatting & day-start helpers
│   │   └── vcard.ts                      # .vcf generator
│   └── models/
│       ├── Brand.ts                      # Mongoose Brand schema (unique publicId)
│       └── Event.ts                      # Mongoose Event schema (index {brandId, createdAt})
└── tests/
    └── smoke.test.ts                     # Unit + integration tests (validation, dedup, bots, IDs)
```

## Database Collections

### `brands`
| Field | Type | Notes |
|-------|------|-------|
| `publicId` | String | Unique index, 6-char nanoid (`23456789abcdefghjkmnpqrstuvwxyz`), immutable |
| `name` | String | Required |
| `phone` | String | Required, normalized `+91XXXXXXXXXX` |
| `whatsapp` | String | Required, normalized `+91XXXXXXXXXX` |
| `googleReviewUrl` | String | Required, `https://` + Google domain check |
| `logoUrl` | String? | Optional, `https://` |
| `instagramUrl` | String? | Optional, `https://` |
| `email` | String? | Optional |
| `address` | String? | Optional |
| `themeColor` | String? | Optional hex color |
| `standPlacement` | String? | Optional note (e.g., "Cash Counter") |
| `mode` | Enum | `"direct"` \| `"profile"` |
| `status` | Enum | `"active"` \| `"paused"` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### `events`
| Field | Type | Notes |
|-------|------|-------|
| `brandId` | ObjectId | Ref `Brand`, required |
| `type` | Enum | `tap`, `page_view`, `review_click`, `save_contact`, `call_click`, `whatsapp_click`, `instagram_click` |
| `source` | Enum | `nfc`, `qr`, `direct`, `unknown` |
| `deviceType` | Enum | `mobile`, `tablet`, `desktop`, `unknown` |
| `visitorId` | String? | Optional anonymous cookie ID used only for 30s tap dedup |
| `createdAt` | Date | Default `Date.now` |

**Indexes**:
- `brands`: `{ publicId: 1 }` (unique)
- `events`: `{ brandId: 1, createdAt: -1 }`
- `events` (dedup helper): `{ brandId: 1, visitorId: 1, type: 1, createdAt: -1 }` (sparse)

## Key Flows

### Tap Redirect (`/r/[id]?s=nfc|qr`)
1. Read `User-Agent` and `gr_vid` cookie (create new anonymous ID if missing).
2. Look up `Brand` by `publicId` (lean query). If not found or `status === "paused"` → 302 to `/unavailable`.
3. Determine target URL: `mode === "direct"` → `brand.googleReviewUrl`; `mode === "profile"` → `/b/${brand.publicId}`.
4. In a `try/catch` that never blocks or throws:
   - If not a known bot/preview crawler:
     - Check if an event `{ brandId, type: "tap", visitorId, createdAt >= now - 30s }` exists.
     - If not, insert `tap` event with `source`, `deviceType`, `visitorId`.
5. Return `NextResponse.redirect(target, 302)` and attach `gr_vid` cookie (`httpOnly`, `SameSite=Lax`, 30 days) if newly generated.

### Profile Page (`/b/[id]`)
1. Server component loads `Brand` by `publicId`. If missing or paused → render friendly unavailable state.
2. Render shared mobile-first template with brand theme color, logo, name, always-visible "Rate us on Google" button, Save Contact (`.vcf`), Call (`tel:`), WhatsApp (`wa.me`), and Instagram (hide empty optional buttons).
3. Client component fires `navigator.sendBeacon` / `fetch('/api/track', { keepalive: true })` for `page_view` and button clicks. Action navigation always proceeds immediately even if tracking fails.
