import { z } from "zod";

export function normalizeIndianPhone(input: string): string {
  const cleaned = input.replace(/[\s\-().]/g, "");
  let digits = cleaned;

  if (digits.startsWith("+91")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(digits)) {
    throw new Error("Enter a valid 10-digit Indian mobile number");
  }

  return `+91${digits}`;
}

export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isGoogleReviewUrl(value: string): boolean {
  if (!isHttpsUrl(value)) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();

    if (host === "g.page" || host === "maps.app.goo.gl" || host === "search.google.com") {
      return true;
    }

    if (host === "goo.gl") {
      return url.pathname.startsWith("/maps");
    }

    // Matches google.com, google.co.in, www.google.com, maps.google.co.in, etc.
    if (/(^|\.)google\.([a-z]{2,3}|co\.[a-z]{2}|com\.[a-z]{2})$/.test(host)) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

const phoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required")
  .transform((val, ctx) => {
    try {
      return normalizeIndianPhone(val);
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid Indian phone number (will be saved as +91XXXXXXXXXX)",
      });
      return z.NEVER;
    }
  });

const optionalHttpsUrl = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" ? undefined : v))
  .refine((v) => v === undefined || isHttpsUrl(v), {
    message: "URL must start with https://",
  });

const optionalLogoUrl = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" ? undefined : v))
  .refine(
    (v) =>
      v === undefined ||
      isHttpsUrl(v) ||
      /^\/api\/logos\/[0-9a-fA-F]{24}$/.test(v),
    {
      message: "Logo must be an uploaded image or start with https://",
    }
  );

const googleReviewUrlSchema = z
  .string()
  .trim()
  .min(1, "Google review link is required")
  .refine(isHttpsUrl, { message: "Google review link must start with https://" })
  .refine(isGoogleReviewUrl, {
    message: "Google review link must be a valid Google domain (e.g. g.page, maps.app.goo.gl, google.com)",
  });

const optionalEmail = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" ? undefined : v))
  .refine((v) => v === undefined || z.string().email().safeParse(v).success, {
    message: "Enter a valid email address",
  });

const optionalHexColor = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" ? undefined : v))
  .refine((v) => v === undefined || /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v), {
    message: "Theme colour must be a hex code like #1a73e8",
  });

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v === "" ? undefined : v));

const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "login",
  "logout",
  "new",
  "edit",
  "unavailable",
  "static",
  "assets",
]);

export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const optionalSlug = z
  .string()
  .trim()
  .optional()
  .transform((v) => {
    if (!v) return undefined;
    const cleaned = normalizeSlug(v);
    return cleaned === "" ? undefined : cleaned;
  })
  .refine(
    (v) => v === undefined || (v.length >= 2 && v.length <= 60 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)),
    {
      message: "Custom URL name must be 2–60 characters (letters, numbers, and hyphens only)",
    }
  )
  .refine((v) => v === undefined || !RESERVED_SLUGS.has(v), {
    message: "This URL name is reserved. Please choose another one.",
  });

export const brandCreateSchema = z.object({
  name: z.string().trim().min(1, "Brand name is required").max(120),
  slug: optionalSlug,
  slugLocked: z.boolean().optional(),
  phone: phoneSchema,
  whatsapp: phoneSchema,
  googleReviewUrl: googleReviewUrlSchema,
  logoUrl: optionalLogoUrl,
  instagramUrl: optionalHttpsUrl,
  email: optionalEmail,
  address: optionalText(300),
  locationUrl: optionalHttpsUrl,
  themeColor: optionalHexColor,
  standPlacement: optionalText(120),
  mode: z.enum(["direct", "profile"]).default("profile"),
  status: z.enum(["active", "paused"]).default("active"),
});

export const brandUpdateSchema = brandCreateSchema.partial();

export type BrandCreateInput = z.infer<typeof brandCreateSchema>;
export type BrandUpdateInput = z.infer<typeof brandUpdateSchema>;
