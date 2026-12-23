# ROADMAP.md — NFC Google Review Stand MVP

> **Status**: Planned (awaiting user approval to execute)

## Phase Overview

| Phase | Name | Goal | Depends On | Status |
|-------|------|------|------------|--------|
| 1 | Project Setup, DB & Core Utilities | Next.js App Router scaffold, Mongoose models, nanoid, Zod validation, IST/bot helpers, `.env.example` | — | Pending |
| 2 | Admin Auth & Route Protection | Env password login, signed `httpOnly` cookie, server-side guards on `/admin/**` & `/api/admin/**` | Phase 1 | Pending |
| 3 | Admin Brand Management & QR Sharing | Brand CRUD (no delete, pause only), list with KPIs, form, post-save URLs + copy + downloadable QR | Phase 2 | Pending |
| 4 | Public Redirect, Profile & Tracking | `/r/[id]` 302 redirect with bot filter + 30s dedup, `/b/[id]` profile + `.vcf`, `/api/track` | Phase 1 | Pending |
| 5 | Brand Analytics, Testing & Docs | Per-brand analytics page (IST charts, NFC vs QR, recent events), automated tests, `README.md` | Phases 3, 4 | Pending |

## Execution Order

```text
Phase 1 ──┬──► Phase 2 ──► Phase 3 ──┐
          │                          ├──► Phase 5
          └──► Phase 4 ──────────────┘
```

Phases 2/3 and Phase 4 touch disjoint route trees (`admin` vs `r`/`b`/`api/track`) and can run sequentially or in parallel once Phase 1 is complete.
