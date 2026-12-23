import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { Brand } from "@/models/Brand";
import { normalizeSource, recordEventSafe, VISITOR_COOKIE_NAME } from "@/lib/tracking";

const trackSchema = z.object({
  publicId: z.string().trim().min(1).max(20),
  type: z.enum([
    "page_view",
    "review_click",
    "save_contact",
    "call_click",
    "whatsapp_click",
    "instagram_click",
  ]),
  source: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = trackSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    await connectToDatabase();
    const brand = await Brand.findOne({
      publicId: parsed.data.publicId.toLowerCase(),
      status: "active",
    })
      .select("_id")
      .lean();

    if (!brand) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    const userAgent = req.headers.get("user-agent");
    const visitorId = req.cookies.get(VISITOR_COOKIE_NAME)?.value;
    const source = normalizeSource(parsed.data.source);

    await recordEventSafe({
      brandId: String(brand._id),
      type: parsed.data.type,
      source,
      userAgent,
      visitorId,
    });
  } catch (err) {
    console.error("[api/track] non-fatal error:", err);
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
