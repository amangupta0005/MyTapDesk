import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Brand } from "@/models/Brand";
import {
  normalizeSource,
  recordEventSafe,
  VISITOR_COOKIE_NAME,
} from "@/lib/tracking";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const publicId = id.trim().toLowerCase();
  const origin = req.nextUrl.origin;

  let brand: {
    _id: unknown;
    publicId: string;
    mode: "direct" | "profile";
    status: "active" | "paused";
    googleReviewUrl: string;
  } | null = null;

  try {
    await connectToDatabase();
    brand = await Brand.findOne({
      $or: [{ publicId }, { slug: publicId }],
    })
      .select("_id publicId mode status googleReviewUrl")
      .lean();
  } catch (err) {
    console.error("[redirect] brand lookup failed:", err);
    return NextResponse.redirect(new URL("/unavailable", origin), { status: 302 });
  }

  if (!brand || brand.status !== "active") {
    return NextResponse.redirect(new URL("/unavailable", origin), { status: 302 });
  }

  const source = normalizeSource(req.nextUrl.searchParams.get("s"));
  const userAgent = req.headers.get("user-agent");
  const existingVisitorId = req.cookies.get(VISITOR_COOKIE_NAME)?.value;
  const visitorId = existingVisitorId || crypto.randomUUID();

  // Never allow tracking errors to block the redirect.
  try {
    await recordEventSafe({
      brandId: String(brand._id),
      type: "tap",
      source,
      userAgent,
      visitorId,
    });
  } catch (err) {
    console.error("[redirect] non-fatal tracking error:", err);
  }

  const target =
    brand.mode === "direct"
      ? brand.googleReviewUrl
      : new URL(`/b/${brand.publicId}?s=${source}`, origin).toString();

  const res = NextResponse.redirect(target, { status: 302 });

  if (!existingVisitorId) {
    res.cookies.set(VISITOR_COOKIE_NAME, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });
  }

  return res;
}
