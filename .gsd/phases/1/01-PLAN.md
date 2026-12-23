---
phase: 1
plan: 1
wave: 1
depends_on: []
files_modified:
  - package.json
  - next.config.ts
  - tsconfig.json
  - .env.example
  - src/lib/env.ts
  - src/lib/mongodb.ts
  - src/models/Brand.ts
  - src/models/Event.ts
  - src/lib/id.ts
  - src/lib/validation.ts
  - src/lib/time.ts
  - src/lib/tracking.ts
autonomous: true
user_setup:
  - service: mongodb-atlas
    why: "Database for brands and events collections"
    env_vars:
      - name: MONGODB_URI
        source: "MongoDB Atlas -> Cluster -> Connect -> Drivers"
      - name: ADMIN_PASSWORD
        source: "Choose a strong admin password"
      - name: SESSION_SECRET
        source: "Random 32+ byte secret (e.g., openssl rand -base64 32)"
      - name: NEXT_PUBLIC_BASE_URL
        source: "http://localhost:3000 locally, production domain on deploy"

must_haves:
  truths:
    - "Next.js App Router + TypeScript + Tailwind CSS project builds cleanly"
    - "Mongoose connection is cached across serverless invocations"
    - "Brand model enforces unique immutable publicId with nanoid alphabet 23456789abcdefghjkmnpqrstuvwxyz"
    - "Event model has compound index on { brandId: 1, createdAt: -1 }"
    - "Server validation rejects non-HTTPS URLs and non-Google review domains, and normalizes Indian phone numbers to +91XXXXXXXXXX"
  artifacts:
    - ".env.example exists with all 4 required env vars"
    - "src/lib/mongodb.ts exports connectToDatabase()"
    - "src/models/Brand.ts and src/models/Event.ts exist"
    - "src/lib/validation.ts exports brandCreateSchema and brandUpdateSchema"
---

# Plan 1.1: Project Setup, Database & Core Utilities

<objective>
Scaffold the Next.js App Router project, configure serverless-safe MongoDB Atlas connectivity via Mongoose, define the `brands` and `events` models with proper indexes, and build core utilities (nanoid generator, Zod validation, IST time helpers, bot/device detection).

Purpose: Establish a rock-solid foundation shared by both admin and public routes.
Output: Building Next.js skeleton, `.env.example`, Mongoose models, and pure helper modules in `src/lib/`.
</objective>

<context>
Load for context:
- .gsd/SPEC.md
- .gsd/ARCHITECTURE.md
</context>

<tasks>

<task type="auto">
  <name>Scaffold Next.js App Router project and .env.example</name>
  <files>package.json, next.config.ts, tsconfig.json, .env.example, src/lib/env.ts</files>
  <action>
    Initialize Next.js (App Router, TypeScript, Tailwind CSS, ESLint, `src/` directory).
    Install dependencies: `mongoose`, `nanoid`, `zod`, `jose`, `qrcode`, `@types/qrcode`, `recharts`, `lucide-react`.
    Add dev dependency `tsx` (and/or `vitest` for smoke tests).
    Create `.env.example` containing `MONGODB_URI`, `ADMIN_PASSWORD`, `SESSION_SECRET`, and `NEXT_PUBLIC_BASE_URL` with descriptive placeholder comments.
    Create `src/lib/env.ts` with typed getters that throw clear error messages when required env vars are missing (never hardcode fallback secrets).
    AVOID: Calling `env` getters at module import time during `next build` because env vars may not be present at build time; evaluate lazily inside functions.
  </action>
  <verify>npm run build</verify>
  <done>Project dependencies installed, `.env.example` present with all 4 env vars, and `npm run build` succeeds.</done>
</task>

<task type="auto">
  <name>Create cached Mongoose connection and Brand/Event models</name>
  <files>src/lib/mongodb.ts, src/models/Brand.ts, src/models/Event.ts</files>
  <action>
    Create `src/lib/mongodb.ts` caching `{ conn, promise }` on `globalThis` to reuse connections across serverless/hot-reload invocations. Disable `bufferCommands` so connection errors fail fast.
    Create `src/models/Brand.ts`:
    - `publicId`: String, required, unique index, immutable: true
    - `name`, `phone`, `whatsapp`, `googleReviewUrl`: required strings
    - `logoUrl`, `instagramUrl`, `email`, `address`, `themeColor`, `standPlacement`: optional strings
    - `mode`: `"direct" | "profile"`, default `"profile"`
    - `status`: `"active" | "paused"`, default `"active"`
    - `timestamps: true`
    Create `src/models/Event.ts`:
    - `brandId`: `Schema.Types.ObjectId`, ref `"Brand"`, required
    - `type`: enum (`tap`, `page_view`, `review_click`, `save_contact`, `call_click`, `whatsapp_click`, `instagram_click`)
    - `source`: enum (`nfc`, `qr`, `direct`, `unknown`), default `"unknown"`
    - `deviceType`: enum (`mobile`, `tablet`, `desktop`, `unknown`), default `"unknown"`
    - `visitorId`: optional String (for 30s tap dedup)
    - `createdAt`: Date, default `Date.now`
    - Indexes: `{ brandId: 1, createdAt: -1 }` and sparse `{ brandId: 1, visitorId: 1, type: 1, createdAt: -1 }`
    AVOID: Re-registering models on hot reload — always use `mongoose.models.Brand || mongoose.model(...)`.
  </action>
  <verify>npx tsc --noEmit</verify>
  <done>TypeScript compiles cleanly with strict types for both models and cached connection helper.</done>
</task>

<task type="auto">
  <name>Build nanoid, validation, IST time, and tracking helpers</name>
  <files>src/lib/id.ts, src/lib/validation.ts, src/lib/time.ts, src/lib/tracking.ts</files>
  <action>
    `src/lib/id.ts`: `generatePublicId()` using `nanoid`'s `customAlphabet('23456789abcdefghjkmnpqrstuvwxyz', 6)`.
    `src/lib/validation.ts`:
    - `normalizeIndianPhone(input: string): string` — strip spaces/dashes/parens; accept 10-digit, `0`+10, `91`+10, or `+91`+10 starting with `[6-9]`; return `+91XXXXXXXXXX`, else throw/fail Zod refinement.
    - `isHttpsUrl(val)` — parse with `new URL`, require `protocol === "https:"`.
    - `isGoogleReviewUrl(val)` — require HTTPS + hostname matching Google domains (`google.com`, `google.co.in`, `*.google.*`, `g.page`, `maps.app.goo.gl`, `search.google.com`, or `goo.gl` with `/maps` path).
    - `brandCreateSchema` & `brandUpdateSchema` (disallow changing `publicId`).
    `src/lib/time.ts`: `ASIA_KOLKATA_TZ = "Asia/Kolkata"`, `formatIST(date)`, `getISTDayStartUTC(date = new Date())`, `getISTDateKey(date)`.
    `src/lib/tracking.ts`: `isBotUserAgent(ua)`, `detectDeviceType(ua)`, `normalizeSource(s)`, `recordEventSafe(...)` wrapped in `try/catch` that checks 30s dedup window for `tap` events using `visitorId`.
    AVOID: Using `Date.toLocaleString()` without explicit `timeZone: "Asia/Kolkata"`, which breaks on UTC serverless hosts.
  </action>
  <verify>npx tsc --noEmit</verify>
  <done>All helper modules compile cleanly and export well-typed functions for Phases 2–5.</done>
</task>

</tasks>

<verification>
After all tasks, verify:
- [ ] `npm run build` exits 0
- [ ] `npx tsc --noEmit` exits 0
- [ ] `.env.example` lists `MONGODB_URI`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `NEXT_PUBLIC_BASE_URL`
- [ ] `Event` schema includes compound index `{ brandId: 1, createdAt: -1 }`
</verification>

<success_criteria>
- [ ] All tasks verified
- [ ] Must-haves confirmed
</success_criteria>
