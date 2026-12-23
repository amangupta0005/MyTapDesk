---
phase: 5
plan: 1
wave: 4
depends_on: ["3.1", "4.1"]
files_modified:
  - src/app/api/admin/brands/[publicId]/analytics/route.ts
  - src/components/admin/BrandAnalyticsCharts.tsx
  - src/app/admin/brands/[publicId]/page.tsx
  - tests/smoke.test.ts
  - README.md
autonomous: true

must_haves:
  truths:
    - "Brand analytics page shows daily tap chart (IST), clicks per button, NFC vs QR split, and recent events"
    - "Analytics queries are strictly scoped by brandId with zero cross-brand data leakage"
    - "Automated tests pass for validation (+91 normalization, HTTPS/Google domain check), nanoid alphabet, bot detection, and vCard output"
    - "README.md documents MongoDB Atlas setup, local run, environment variables, and Vercel deployment steps"
  artifacts:
    - "src/app/api/admin/brands/[publicId]/analytics/route.ts returns scoped IST analytics"
    - "src/app/admin/brands/[publicId]/page.tsx renders charts and recent events table"
    - "tests/smoke.test.ts passes"
    - "README.md exists with complete setup and deployment instructions"
---

# Plan 5.1: Brand Analytics, Testing & Documentation

<objective>
Build the per-brand analytics dashboard with `Asia/Kolkata` daily charts and recent events, run automated smoke tests covering core validation/tracking/redirect logic, and write a concise `README.md` for MongoDB Atlas setup, local development, and deployment.

Purpose: Complete the MVP with full observability, verified correctness, and clear handoff documentation.
Output: Analytics API & page, passing test suite, and complete `README.md`.
</objective>

<context>
Load for context:
- .gsd/SPEC.md
- src/models/Brand.ts
- src/models/Event.ts
- src/lib/time.ts
- src/lib/tracking.ts
- src/lib/validation.ts
</context>

<tasks>

<task type="auto">
  <name>Create scoped brand analytics API and dashboard page</name>
  <files>src/app/api/admin/brands/[publicId]/analytics/route.ts, src/components/admin/BrandAnalyticsCharts.tsx, src/app/admin/brands/[publicId]/page.tsx</files>
  <action>
    `GET /api/admin/brands/[publicId]/analytics`: protected by `requireAdminSession()`. Look up brand by `publicId`; return `404` if missing. Query `events` strictly matching `{ brandId: brand._id }`:
    - `dailyTaps`: last 14 or 30 days grouped by IST date (`$dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" }`), zero-filled so the chart is continuous.
    - `buttonClicks`: counts for `page_view`, `review_click`, `save_contact`, `call_click`, `whatsapp_click`, `instagram_click`.
    - `sourceSplit`: counts of `tap` events for `nfc` vs `qr` (plus `direct`/`unknown` if any).
    - `recentEvents`: latest 50 events (`type`, `source`, `deviceType`, `createdAt`).
    `BrandAnalyticsCharts.tsx`: Recharts responsive bar/line chart for daily taps, bar/pie chart for NFC vs QR, and clean horizontal bars/cards for clicks per button.
    `src/app/admin/brands/[publicId]/page.tsx`: renders brand header (status badge, mode badge, Edit button), `BrandShareCard` toggle/section, summary stat cards, `BrandAnalyticsCharts`, and Recent Events table formatted in `Asia/Kolkata` (`formatIST`).
  </action>
  <verify>npm run build</verify>
  <done>Analytics API and page compile cleanly and display IST dates, charts, and recent events scoped to one brand.</done>
</task>

<task type="auto">
  <name>Add automated smoke tests and run verification checks</name>
  <files>tests/smoke.test.ts</files>
  <action>
    Write focused unit tests (using Node's built-in `node:test` + `node:assert` via `npx tsx --test tests/smoke.test.ts`, avoiding heavy test framework bloat):
    - `generatePublicId()` always returns 6 chars from `23456789abcdefghjkmnpqrstuvwxyz`
    - `normalizeIndianPhone()` handles `9876543210`, `09876543210`, `919876543210`, `+91 98765-43210` and rejects invalid inputs
    - `brandCreateSchema` accepts valid Google HTTPS review links (`g.page`, `maps.app.goo.gl`, `search.google.com`, `google.co.in`) and rejects `http://` and non-Google domains
    - `isBotUserAgent()` detects crawlers/link-preview bots (Googlebot, WhatsApp, facebookexternalhit, Twitterbot, Slackbot) and allows normal mobile Safari/Chrome UAs
    - `detectDeviceType()` classifies mobile, tablet, desktop correctly
    - `buildVCard()` escapes special chars and outputs valid `BEGIN:VCARD` / `END:VCARD`
    - `getISTDayStartUTC()` and `formatIST()` behave correctly around UTC midnight
    Run tests and verify exit code 0.
  </action>
  <verify>npx tsx --test tests/smoke.test.ts</verify>
  <done>All smoke tests pass with exit code 0.</done>
</task>

<task type="auto">
  <name>Write README.md with Atlas setup, local run, and deployment guide</name>
  <files>README.md</files>
  <action>
    Create a crisp, practical `README.md` covering:
    1. Overview & tech stack
    2. Environment variables (`MONGODB_URI`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `NEXT_PUBLIC_BASE_URL`)
    3. MongoDB Atlas setup (free M0 cluster, DB user, Network Access IP allowlist, connection string)
    4. Local run steps (`npm install`, copy `.env.example` to `.env.local`, `npm run dev`, run tests)
    5. Vercel deployment steps (env vars, build, post-deploy smoke checks for `/r/[id]`, `/b/[id]`, `/admin`)
    6. Brief notes on pilot workflow (pause instead of delete, IST reporting, bot filtering & 30s tap dedup)
  </action>
  <verify>Test-Path README.md</verify>
  <done>README.md exists and clearly documents Atlas setup, local run, and deployment steps.</done>
</task>

</tasks>

<verification>
After all tasks, verify:
- [ ] `npm run build` exits 0
- [ ] `npx tsx --test tests/smoke.test.ts` passes
- [ ] `README.md` covers Atlas setup, local run, and deployment
</verification>

<success_criteria>
- [ ] All tasks verified
- [ ] Must-haves confirmed
</success_criteria>
