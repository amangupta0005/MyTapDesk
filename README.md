# NFC Google Review Stand MVP

A minimal, reliable MVP for managing NFC & QR Google review stands built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **MongoDB Atlas (Mongoose)**.

## Features

- **Single-user Admin Panel** (`/admin`) protected on the server with `ADMIN_PASSWORD` and a signed `httpOnly` cookie (`SESSION_SECRET`, HS256 via `jose`).
- **Brand Management**: Create/edit brands with collision-safe 6-character `nanoid` IDs (`23456789abcdefghjkmnpqrstuvwxyz`). Brands are **paused** instead of deleted so `publicId` values are never changed or reused.
- **Share Links & Downloadable QR**: Copyable Brand Page URL, NFC URL, QR URL, and high-res QR PNG download right after saving.
- **Tap Redirect (`/r/[id]?s=nfc|qr`)**: Records taps safely (ignores bots/link-preview crawlers, deduplicates repeat taps from the same anonymous `gr_vid` cookie within 30 seconds) and returns HTTP **302** to either the Google review link (`direct` mode) or `/b/[id]` (`profile` mode).
- **Shared Mobile-First Brand Profile (`/b/[id]`)**: Logo, name, always-visible **Rate us on Google** button, Save Contact (`.vcf` download), Call (`tel:`), WhatsApp (`wa.me`), and Instagram (empty optional buttons hidden).
- **Brand Analytics (`/admin/brands/[publicId]`)**: Scoped strictly per brand — daily tap chart, NFC vs QR breakdown, clicks per button, and recent events in `Asia/Kolkata` (IST).
- **Server Validation**: HTTPS-only URLs, Google review domain verification, and Indian phone/WhatsApp normalization to `+91XXXXXXXXXX`.

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in:

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `ADMIN_PASSWORD` | Password for `/admin/login` |
| `SESSION_SECRET` | Random 32+ byte secret to sign the `httpOnly` session cookie |
| `NEXT_PUBLIC_BASE_URL` | Base URL with no trailing slash (e.g. `http://localhost:3000` or your Vercel domain) |

Generate `SESSION_SECRET`:

```bash
openssl rand -base64 32
```

---

## 1. MongoDB Atlas Setup

1. Create a free **M0** cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user with read/write privileges.
3. Under **Network Access**, allow your local IP (and `0.0.0.0/0` if deploying on Vercel serverless).
4. Click **Connect → Drivers** and copy the `mongodb+srv://...` connection string into `MONGODB_URI` (include a database name such as `/google_reviewer`).

Mongoose automatically creates the `brands` and `events` collections and indexes (`publicId` unique, `events { brandId: 1, createdAt: -1 }`).

---

## 2. Local Run

```bash
npm install
cp .env.example .env.local
# Edit .env.local with your Atlas URI, password, and session secret
npm run dev
```

Open [http://localhost:3000/admin](http://localhost:3000/admin) and sign in with `ADMIN_PASSWORD`.

### Verify & Test

```bash
npm run typecheck
npm test
npm run build
```

---

## 3. Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com/).
3. Add environment variables in **Project Settings → Environment Variables**:
   - `MONGODB_URI`
   - `ADMIN_PASSWORD`
   - `SESSION_SECRET`
   - `NEXT_PUBLIC_BASE_URL` (set to your production URL, e.g. `https://reviews.yourdomain.com`)
4. Deploy.
5. Run a quick smoke check:
   - Log in at `/admin/login` and create a test brand.
   - Open the generated NFC URL (`/r/<id>?s=nfc`) and confirm it returns HTTP `302` to the expected target.
   - Tap twice within 30 seconds on the same device and verify only 1 tap is counted.
   - Pause the brand and verify `/r/<id>` and `/b/<id>` show the friendly unavailable page.
