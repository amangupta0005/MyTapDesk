---
phase: 3
plan: 1
wave: 3
depends_on: ["2.1"]
files_modified:
  - src/app/api/admin/brands/route.ts
  - src/app/api/admin/brands/[publicId]/route.ts
  - src/components/admin/CopyButton.tsx
  - src/components/admin/BrandShareCard.tsx
  - src/components/admin/BrandForm.tsx
  - src/app/admin/page.tsx
  - src/app/admin/brands/new/page.tsx
  - src/app/admin/brands/[publicId]/edit/page.tsx
  - src/app/page.tsx
autonomous: true

must_haves:
  truths:
    - "Admin can create a brand with a unique 6-char nanoid publicId (retrying on collision)"
    - "Admin can edit a brand and pause/reactivate it; no delete endpoint exists and publicId never changes"
    - "Brand list displays name, status, NFC/QR taps, review clicks, taps today (IST), and last tap (IST)"
    - "After saving, admin sees brand page URL, NFC URL, QR URL with copy buttons and a downloadable QR code"
  artifacts:
    - "src/app/api/admin/brands/route.ts supports GET (with aggregated stats) and POST"
    - "src/app/api/admin/brands/[publicId]/route.ts supports GET and PATCH (no DELETE)"
    - "src/components/admin/BrandShareCard.tsx renders copyable URLs and downloadable QR PNG"
---

# Plan 3.1: Admin Brand Management & QR Sharing

<objective>
Build the brand CRUD APIs (with collision-safe `publicId` generation and no delete route), the admin brand list dashboard with aggregated IST KPIs, the shared create/edit brand form, and the post-save URL & downloadable QR code share card.

Purpose: Let the admin onboard and manage the 3–5 pilot brands and generate stand NFC/QR links immediately.
Output: Full admin brand management workflow from creation to printable QR download.
</objective>

<context>
Load for context:
- .gsd/SPEC.md
- src/models/Brand.ts
- src/models/Event.ts
- src/lib/validation.ts
- src/lib/id.ts
- src/lib/time.ts
- src/lib/auth.ts
</context>

<tasks>

<task type="auto">
  <name>Build admin brands API routes (list with stats, create, get, patch)</name>
  <files>src/app/api/admin/brands/route.ts, src/app/api/admin/brands/[publicId]/route.ts</files>
  <action>
    Protect every handler with `requireAdminSession()` (defense-in-depth beyond middleware).
    `GET /api/admin/brands`: load all brands sorted by `createdAt` desc; run a single MongoDB aggregation on `events` grouped by `brandId` to compute: `nfcTaps`, `qrTaps`, `totalTaps`, `reviewClicks`, `tapsToday` (using `getISTDayStartUTC()`), and `lastTapAt`. Merge strictly by `brandId` so data never leaks across brands.
    `POST /api/admin/brands`: validate body with `brandCreateSchema`, generate `publicId = generatePublicId()`, retry up to 5 times if Mongo returns duplicate key error `11000`. Return `201` with created brand.
    `GET /api/admin/brands/[publicId]`: return single brand or `404`.
    `PATCH /api/admin/brands/[publicId]`: validate body with `brandUpdateSchema` (strictly disallow `publicId` changes), update brand, return `200` or `404`.
    AVOID: Implementing a `DELETE` handler — brands must only be paused via `status: "paused"`.
  </action>
  <verify>npx tsc --noEmit</verify>
  <done>API routes compile cleanly with collision retry, IST stats aggregation, and zero delete routes.</done>
</task>

<task type="auto">
  <name>Build BrandForm, CopyButton, and BrandShareCard components</name>
  <files>src/components/admin/CopyButton.tsx, src/components/admin/BrandShareCard.tsx, src/components/admin/BrandForm.tsx</files>
  <action>
    `CopyButton.tsx`: copies text to clipboard and briefly shows "Copied!".
    `BrandShareCard.tsx`: takes `publicId`, `name`, and `baseUrl` (`NEXT_PUBLIC_BASE_URL` or window origin fallback). Displays:
    - Brand page URL: `${baseUrl}/b/${publicId}`
    - NFC URL: `${baseUrl}/r/${publicId}?s=nfc`
    - QR URL: `${baseUrl}/r/${publicId}?s=qr`
    Each with a `CopyButton`. Generates a high-resolution QR code encoding the **QR URL** using `qrcode.toDataURL(..., { width: 512, margin: 2 })` with a "Download QR (PNG)" button.
    `BrandForm.tsx`: shared client form for create & edit modes.
    - Required: Name, Phone, WhatsApp Number, Google Review Link
    - Optional: Logo URL, Instagram Link, Email, Address, Theme Colour (color picker + hex input), Stand Placement
    - Settings: Mode (`direct` | `profile`), Status (`active` | `paused`)
    Shows server-side Zod field errors inline. After saving a brand, displays `BrandShareCard` prominently with links to Analytics and Back to Brands.
  </action>
  <verify>npx tsc --noEmit</verify>
  <done>Form, copy buttons, and downloadable QR share card compile cleanly.</done>
</task>

<task type="auto">
  <name>Build admin brand list, new brand, edit brand, and root page</name>
  <files>src/app/admin/page.tsx, src/app/admin/brands/new/page.tsx, src/app/admin/brands/[publicId]/edit/page.tsx, src/app/page.tsx</files>
  <action>
    `src/app/admin/page.tsx`: server component (dynamic, `force-dynamic`) displaying all brands with columns: Name (with stand placement badge), Status (`active`/`paused`), NFC/QR Taps, Review Clicks, Taps Today (IST), Last Tap (IST formatted), and quick links to Analytics & Edit. Show a clean empty state with "+ Add first brand" CTA.
    `src/app/admin/brands/new/page.tsx`: renders `BrandForm` in create mode.
    `src/app/admin/brands/[publicId]/edit/page.tsx`: loads brand by `publicId`, renders `BrandForm` in edit mode alongside `BrandShareCard` so QR/NFC URLs are always accessible.
    `src/app/page.tsx`: redirect to `/admin`.
  </action>
  <verify>npm run build</verify>
  <done>All admin brand management pages compile and render cleanly in Next.js production build.</done>
</task>

</tasks>

<verification>
After all tasks, verify:
- [ ] `npm run build` succeeds
- [ ] Creating a brand generates a 6-char `publicId` from the exact alphabet and shows Brand/NFC/QR URLs + downloadable QR
- [ ] Editing a brand preserves `publicId` and updates `status: "paused"`
- [ ] Brand list displays IST-based `tapsToday` and `lastTap`
</verification>

<success_criteria>
- [ ] All tasks verified
- [ ] Must-haves confirmed
</success_criteria>
