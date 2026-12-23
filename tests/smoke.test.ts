import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generatePublicId, PUBLIC_ID_ALPHABET, PUBLIC_ID_LENGTH } from "../src/lib/id";
import {
  brandCreateSchema,
  isGoogleReviewUrl,
  isHttpsUrl,
  normalizeIndianPhone,
} from "../src/lib/validation";
import {
  detectDeviceType,
  isBotUserAgent,
  normalizeSource,
} from "../src/lib/tracking";
import { buildVCard, toSafeFilename } from "../src/lib/vcard";
import { formatIST, getISTDateKey, getISTDayStartUTC } from "../src/lib/time";

describe("generatePublicId", () => {
  it("always returns a 6-character string from the exact allowed alphabet", () => {
    const allowed = new Set(PUBLIC_ID_ALPHABET.split(""));
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const id = generatePublicId();
      assert.equal(id.length, PUBLIC_ID_LENGTH);
      for (const ch of id) {
        assert.ok(allowed.has(ch), `Unexpected char "${ch}" in id "${id}"`);
      }
      seen.add(id);
    }
    assert.ok(seen.size > 195, "Expected high uniqueness across 200 generated IDs");
  });
});

describe("normalizeIndianPhone", () => {
  it("normalizes common Indian phone formats to +91XXXXXXXXXX", () => {
    assert.equal(normalizeIndianPhone("9876543210"), "+919876543210");
    assert.equal(normalizeIndianPhone("09876543210"), "+919876543210");
    assert.equal(normalizeIndianPhone("919876543210"), "+919876543210");
    assert.equal(normalizeIndianPhone("+91 98765-43210"), "+919876543210");
  });

  it("rejects invalid phone numbers", () => {
    assert.throws(() => normalizeIndianPhone("12345"));
    assert.throws(() => normalizeIndianPhone("5876543210"));
    assert.throws(() => normalizeIndianPhone("abcdefghij"));
  });
});

describe("URL & Google review link validation", () => {
  it("allows only https URLs", () => {
    assert.equal(isHttpsUrl("https://example.com"), true);
    assert.equal(isHttpsUrl("http://example.com"), false);
    assert.equal(isHttpsUrl("javascript:alert(1)"), false);
  });

  it("accepts valid Google review domains and rejects non-Google domains", () => {
    assert.equal(isGoogleReviewUrl("https://g.page/r/Cb123456/review"), true);
    assert.equal(isGoogleReviewUrl("https://maps.app.goo.gl/abc123"), true);
    assert.equal(isGoogleReviewUrl("https://search.google.com/local/writereview?placeid=123"), true);
    assert.equal(isGoogleReviewUrl("https://www.google.co.in/maps/place/Test"), true);
    assert.equal(isGoogleReviewUrl("https://goo.gl/maps/xyz"), true);

    assert.equal(isGoogleReviewUrl("http://g.page/r/Cb123456/review"), false);
    assert.equal(isGoogleReviewUrl("https://evil-google.com/review"), false);
    assert.equal(isGoogleReviewUrl("https://example.com/google/review"), false);
    assert.equal(isGoogleReviewUrl("https://goo.gl/notmaps"), false);
  });

  it("validates brandCreateSchema end-to-end", () => {
    const parsed = brandCreateSchema.parse({
      name: "Cafe Test",
      phone: "9876543210",
      whatsapp: "09876543210",
      googleReviewUrl: "https://g.page/r/cafe-test/review",
      logoUrl: "",
      instagramUrl: "https://instagram.com/cafetest",
      mode: "profile",
      status: "active",
    });
    assert.equal(parsed.phone, "+919876543210");
    assert.equal(parsed.whatsapp, "+919876543210");
    assert.equal(parsed.logoUrl, undefined);

    const invalid = brandCreateSchema.safeParse({
      name: "Bad Cafe",
      phone: "9876543210",
      whatsapp: "9876543210",
      googleReviewUrl: "https://notgoogle.com/review",
    });
    assert.equal(invalid.success, false);
  });
});

describe("tracking helpers", () => {
  it("detects known bots and link-preview crawlers", () => {
    assert.equal(isBotUserAgent("Googlebot/2.1 (+http://www.google.com/bot.html)"), true);
    assert.equal(isBotUserAgent("WhatsApp/2.23.20 A"), true);
    assert.equal(isBotUserAgent("facebookexternalhit/1.1"), true);
    assert.equal(isBotUserAgent("Slackbot-LinkExpanding 1.0"), true);
    assert.equal(isBotUserAgent("curl/8.4.0"), true);

    assert.equal(
      isBotUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"
      ),
      false
    );
  });

  it("classifies device types accurately", () => {
    assert.equal(detectDeviceType("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 Mobile)"), "mobile");
    assert.equal(detectDeviceType("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)"), "tablet");
    assert.equal(detectDeviceType("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "desktop");
    assert.equal(detectDeviceType(""), "unknown");
  });

  it("normalizes tap sources", () => {
    assert.equal(normalizeSource("nfc"), "nfc");
    assert.equal(normalizeSource("QR"), "qr");
    assert.equal(normalizeSource("other"), "unknown");
    assert.equal(normalizeSource(null), "unknown");
  });
});

describe("vCard builder", () => {
  it("outputs valid escaped vCard 3.0", () => {
    const vcf = buildVCard({
      name: "Chai; Co, Cafe",
      phone: "+919876543210",
      email: "hi@chai.co",
      address: "12 MG Road, Bengaluru",
      instagramUrl: "https://instagram.com/chaico",
    });
    assert.ok(vcf.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n"));
    assert.ok(vcf.includes("FN:Chai\\; Co\\, Cafe"));
    assert.ok(vcf.includes("TEL;TYPE=CELL:+919876543210"));
    assert.ok(vcf.includes("EMAIL;TYPE=INTERNET:hi@chai.co"));
    assert.ok(vcf.includes("URL:https://instagram.com/chaico"));
    assert.ok(vcf.trimEnd().endsWith("END:VCARD"));
    assert.equal(toSafeFilename("Chai & Co. Cafe"), "chai-co-cafe.vcf");
  });
});

describe("Asia/Kolkata time helpers", () => {
  it("computes IST day start accurately around UTC midnight", () => {
    // 2026-01-10T20:00:00Z is 2026-01-11 01:30 IST
    const instant = new Date("2026-01-10T20:00:00.000Z");
    assert.equal(getISTDateKey(instant), "2026-01-11");
    const dayStart = getISTDayStartUTC(instant);
    // Start of 2026-01-11 IST is 2026-01-10T18:30:00Z
    assert.equal(dayStart.toISOString(), "2026-01-10T18:30:00.000Z");
    assert.ok(formatIST(instant).includes("2026"));
  });
});
