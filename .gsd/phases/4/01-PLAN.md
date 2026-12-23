---
phase: 4
plan: 1
wave: 2
depends_on: ["1.1"]
files_modified:
  - src/app/unavailable/page.tsx
  - src/app/r/[id]/route.ts
  - src/app/b/[id]/page.tsx
  - src/app/api/b/[id]/vcard/route.ts
  - src/app/api/track/route.ts
  - src/lib/vcard.ts
  - src/components/public/BrandProfileActions.tsx
autonomous: true

must_haves:
  truths:
    - "GET /r/[id]?s=nfc|qr returns HTTP 302 to googleReviewUrl (direct mode) or /b/[id] (profile mode)"
    - "Unknown or paused brand IDs route to /unavailable with a friendly message"
    - "Known bots/link-preview crawlers are ignored; repeat taps from same anonymous cookie within 30s count once"
    - "Tracking failure never blocks the 302 redirect or any profile button action"
    - "GET /b/[id] renders one mobile-first template with always-visible Rate us on Google, Save Contact (.vcf), Call, WhatsApp, and Instagram (hiding empty optional buttons)"
  artifacts:
    - "src/app/r/[id]/route.ts exists and returns 302"
    - "src/app/b/[id]/page.tsx renders shared mobile-first template"
    - "src/app/api/b/[id]/vcard/route.ts returns text/vcard .vcf attachment"
    - "src/app/api/track/route.ts handles client event beacons safely"
---

# Plan 4.1: Public Redirect, Brand Profile & Event Tracking

<objective>
Implement the customer-facing NFC/QR tap redirect (`/r/[id]`), the shared mobile-first brand profile page (`/b/[id]`), the `.vcf` Save Contact download endpoint, the non-blocking event tracking endpoint (`/api/track`), and the friendly unavailable page.

Purpose: Deliver the core physical-stand-to-Google-review customer experience with reliable, non-blocking tracking.
Output: Complete public route tree with bot filtering, 30-second tap deduplication, and vCard download.
</objective>

<context>
Load for context:
- .gsd/SPEC.md
- .gsd/ARCHITECTURE.md
- src/models/Brand.ts
- src/models/Event.ts
- src/lib/tracking.ts
</context>

<tasks>

<task type="auto">
  <name>Implement /r/[id] 302 redirect and /unavailable page</name>
  <files>src/app/r/[id]/route.ts, src/app/unavailable/page.tsx</files>
  <action>
    `src/app/unavailable/page.tsx`: clean, friendly mobile-first card ("This review page is currently unavailable" with calm styling).
    `src/app/r/[id]/route.ts`:
    - `export const dynamic = "force-dynamic";`
    - Look up brand by `publicId: id` (`lean()`). Wrap lookup in `try/catch`; if missing or `status !== "active"`, return 302 redirect to `${origin}/unavailable`.
    - Read `?s=nfc|qr` via `normalizeSource()`.
    - Read `gr_vid` cookie; if absent, generate a random UUID (`crypto.randomUUID()`).
    - Determine redirect destination: `mode === "direct"` → `brand.googleReviewUrl`; `mode === "profile"` → `/b/${brand.publicId}`.
    - Inside `try/catch` (never throwing or blocking redirect):
      - If `!isBotUserAgent(userAgent)`, call `recordEventSafe({ brandId: brand._id, type: "tap", source, deviceType, visitorId })` which enforces the 30-second dedup window per `(brandId, visitorId, type: "tap")`.
    - Return `NextResponse.redirect(destination, { status: 302 })`, setting `gr_vid` cookie (`httpOnly`, `sameSite: "lax"`, `maxAge: 60*60*24*30`, `path: "/"`).
    AVOID: Returning `307` or `308` — the requirement explicitly specifies HTTP **302**.
  </action>
  <verify>npx tsc --noEmit</verify>
  <done>Redirect route returns 302, handles missing/paused IDs, filters bots, dedups 30s taps, and never fails on tracking errors.</done>
</task>

<task type="auto">
  <name>Implement vCard download and public /api/track endpoint</name>
  <files>src/lib/vcard.ts, src/app/api/b/[id]/vcard/route.ts, src/app/api/track/route.ts</files>
  <action>
    `src/lib/vcard.ts`: build RFC-compliant vCard 3.0 string (`FN`, `ORG`, `TEL;TYPE=CELL`, optional `EMAIL`, optional `ADR`, optional `URL` for Instagram) with safe escaping of newlines/semicolons/commas.
    `src/app/api/b/[id]/vcard/route.ts`: look up active brand by `publicId`; return 404 if missing/paused. Record `save_contact` event inside `try/catch` (skip bots). Return `.vcf` with `Content-Type: text/vcard; charset=utf-8` and `Content-Disposition: attachment; filename="<safe-name>.vcf"`.
    `src/app/api/track/route.ts`: `POST` accepting `{ publicId, type, source? }` validated by Zod (allow only `page_view`, `review_click`, `save_contact`, `call_click`, `whatsapp_click`, `instagram_click`). Look up active brand, ignore bots, call `recordEventSafe`. Always return `204` or `200 { ok: true }` even on internal tracking errors so UX is never disrupted.
  </action>
  <verify>npx tsc --noEmit</verify>
  <done>vCard generator, download route, and safe tracking endpoint compile cleanly.</done>
</task>

<task type="auto">
  <name>Build shared mobile-first /b/[id] brand profile page</name>
  <files>src/components/public/BrandProfileActions.tsx, src/app/b/[id]/page.tsx</files>
  <action>
    `src/app/b/[id]/page.tsx`: server component (`dynamic = "force-dynamic"`). Load brand by `publicId`; if missing or `status !== "active"`, render the friendly unavailable UI directly (no broken links).
    Render one clean mobile-first card using `brand.themeColor` as a subtle accent (default `#1a73e8`):
    - Logo image (if `logoUrl` present; graceful fallback if image fails to load)
    - Brand name (and optional address)
    - Primary button: **"Rate us on Google"** → `brand.googleReviewUrl` (always shown to everyone — no review gating)
    - Secondary action buttons (hide any empty optional button):
      - Save Contact (`.vcf` download via `/api/b/${brand.publicId}/vcard`)
      - Call (`tel:${brand.phone}`)
      - WhatsApp (`https://wa.me/${brand.whatsapp.replace(/\D/g, "")}`)
      - Instagram (`brand.instagramUrl`, only rendered when present)
    `BrandProfileActions.tsx`: client component that fires `page_view` once on mount and fires click events via `navigator.sendBeacon('/api/track', ...)` (with `fetch(..., { keepalive: true })` fallback) without preventing default link navigation.
  </action>
  <verify>npm run build</verify>
  <done>Profile page builds cleanly, hides empty optional buttons, always shows Google review button, and tracks clicks non-blockingly.</done>
</task>

</tasks>

<verification>
After all tasks, verify:
- [ ] `npm run build` exits 0
- [ ] `/r/[id]?s=nfc` returns HTTP 302 to expected target
- [ ] `/r/nonexistent` redirects to `/unavailable`
- [ ] `/b/[id]` shows "Rate us on Google", hides empty Instagram, downloads valid `.vcf`
</verification>

<success_criteria>
- [ ] All tasks verified
- [ ] Must-haves confirmed
</success_criteria>
