---
phase: 2
plan: 1
wave: 2
depends_on: ["1.1"]
files_modified:
  - src/lib/auth.ts
  - middleware.ts
  - src/app/api/admin/login/route.ts
  - src/app/api/admin/logout/route.ts
  - src/app/admin/login/page.tsx
  - src/app/admin/layout.tsx
  - src/components/admin/LogoutButton.tsx
autonomous: true

must_haves:
  truths:
    - "Unauthenticated requests to /admin (except /admin/login) redirect to /admin/login"
    - "Unauthenticated requests to /api/admin/** (except /api/admin/login) return 401 JSON"
    - "Valid ADMIN_PASSWORD issues a signed httpOnly cookie; invalid password returns 401"
    - "Logout clears the session cookie"
  artifacts:
    - "src/lib/auth.ts exports createSessionToken, verifySessionToken, isAuthenticatedServer"
    - "middleware.ts protects /admin/** and /api/admin/**"
    - "src/app/admin/login/page.tsx renders login form"
---

# Plan 2.1: Admin Authentication & Server-Side Protection

<objective>
Implement single-user password authentication backed by `ADMIN_PASSWORD` and an HMAC-SHA256 signed `httpOnly` cookie (`SESSION_SECRET`), protecting all admin pages and APIs on the server.

Purpose: Ensure no unauthorized user can view brand data, analytics, or create/edit brands.
Output: Working login/logout flow, Edge-compatible middleware guard, and server-component layout guard.
</objective>

<context>
Load for context:
- .gsd/SPEC.md
- src/lib/env.ts
</context>

<tasks>

<task type="auto">
  <name>Create session signing/verification utilities with jose</name>
  <files>src/lib/auth.ts</files>
  <action>
    Use `jose` (`SignJWT` and `jwtVerify` with `HS256` and `SESSION_SECRET`) so verification works identically in both Edge `middleware.ts` and Node route handlers.
    Cookie name: `gr_admin_session`, options: `httpOnly: true`, `sameSite: "lax"`, `path: "/"`, `secure: process.env.NODE_ENV === "production"`, `maxAge: 60 * 60 * 24 * 7` (7 days).
    Implement `verifyAdminPassword(input: string)` using Web Crypto / `crypto.timingSafeEqual` on SHA-256 digests so password length is never leaked.
    Export `requireAdminSession()` helper for defense-in-depth inside every admin API route handler.
    AVOID: Using Node-only `jsonwebtoken` in middleware (fails in Next.js Edge runtime).
  </action>
  <verify>npx tsc --noEmit</verify>
  <done>Auth helpers compile cleanly and support both Edge and Node runtimes.</done>
</task>

<task type="auto">
  <name>Create login/logout API routes and middleware guard</name>
  <files>src/app/api/admin/login/route.ts, src/app/api/admin/logout/route.ts, middleware.ts</files>
  <action>
    `POST /api/admin/login`: parse `{ password }` with Zod, verify with `verifyAdminPassword`, return 401 on failure or 200 with signed `httpOnly` cookie on success.
    `POST /api/admin/logout`: clear `gr_admin_session` cookie and return 200.
    `middleware.ts`: match `["/admin/:path*", "/api/admin/:path*"]`.
    - Allow `/admin/login` and `/api/admin/login` without a cookie.
    - For other `/api/admin/**` paths, verify session token; if invalid/missing return `401 { error: "Unauthorized" }`.
    - For other `/admin/**` paths, verify session token; if invalid/missing redirect to `/admin/login`.
  </action>
  <verify>npm run build</verify>
  <done>Login, logout, and middleware compile cleanly and cover all admin routes.</done>
</task>

<task type="auto">
  <name>Build admin login page, protected layout, and logout button</name>
  <files>src/app/admin/login/page.tsx, src/app/admin/layout.tsx, src/components/admin/LogoutButton.tsx</files>
  <action>
    `src/app/admin/login/page.tsx`: clean Tailwind password-only login form posting to `/api/admin/login`, showing inline error on 401 and redirecting to `/admin` on success.
    `src/app/admin/layout.tsx`: check session server-side via `cookies()` + `verifySessionToken()` (bypass header nav on `/admin/login` route using route group or client check). Render clean minimal top nav with "Brands" link, "+ New Brand" link, and `LogoutButton`.
    `src/components/admin/LogoutButton.tsx`: POST `/api/admin/logout` and redirect to `/admin/login`.
    AVOID: Putting the login page inside a layout that unconditionally redirects unauthenticated users to `/admin/login` (infinite redirect loop). Use a `(protected)` group or check headers/pathname cleanly.
  </action>
  <verify>npm run build</verify>
  <done>Login page renders without redirect loop, protected pages show admin header with logout.</done>
</task>

</tasks>

<verification>
After all tasks, verify:
- [ ] `GET /admin` without cookie redirects to `/admin/login`
- [ ] `GET /api/admin/brands` without cookie returns `401`
- [ ] `POST /api/admin/login` with wrong password returns `401`
- [ ] `POST /api/admin/login` with valid `ADMIN_PASSWORD` returns `200` + `HttpOnly` cookie
</verification>

<success_criteria>
- [ ] All tasks verified
- [ ] Must-haves confirmed
</success_criteria>
