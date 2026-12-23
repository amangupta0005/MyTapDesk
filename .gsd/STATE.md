# STATE.md — Session Memory

## Current Position
- **Mode**: Complete — all 5 phases built and verified
- **SPEC Status**: `FINALIZED`
- **Active Phase**: Done

## Verification Proof
- `npm run typecheck`: exit 0
- `npm test`: 11/11 passing (`tests/smoke.test.ts`)
- `npm run build`: exit 0 (Next.js 15.5.31 production build)

## Key Decisions Made
- **Auth**: HMAC-SHA256 signed session JWT via `jose` stored in `httpOnly` cookie (`gr_admin_session`) so both Next.js Edge `middleware.ts` and Node route handlers can verify it without extra dependencies.
- **Dedup**: Anonymous `gr_vid` cookie + `{ brandId, visitorId, type: "tap", createdAt: { $gte: now - 30s } }` check before insert.
- **Google domain validation**: Strict `https://` protocol + allowlist of Google review hostnames (`google.com`, `google.co.in`, `*.google.*`, `g.page`, `maps.app.goo.gl`, `goo.gl` with `/maps` path, `search.google.com`).
- **Indian phone normalization**: Strip formatting, accept 10 digits, `0` + 10 digits, `91` + 10 digits, or `+91` + 10 digits → output `+91XXXXXXXXXX`.
- **Brand deletion**: Explicitly omitted; `status: "paused"` hides brands and preserves `publicId` forever.
- **Time zone**: Store UTC timestamps in MongoDB; convert to `Asia/Kolkata` in aggregations and UI display.

## Artifacts Created
- `.gsd/SPEC.md`
- `.gsd/ARCHITECTURE.md`
- `.gsd/ROADMAP.md`
- `.gsd/phases/1/01-PLAN.md`
- `.gsd/phases/2/01-PLAN.md`
- `.gsd/phases/3/01-PLAN.md`
- `.gsd/phases/4/01-PLAN.md`
- `.gsd/phases/5/01-PLAN.md`
