import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Brand } from "@/models/Brand";
import { buildVCard, toSafeFilename } from "@/lib/vcard";
import { normalizeSource, recordEventSafe } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const publicId = id.trim().toLowerCase();

  await connectToDatabase();
  const brand = await Brand.findOne({ publicId }).lean();

  if (!brand || brand.status !== "active") {
    return NextResponse.json({ error: "Brand not found" }, { status: 404 });
  }

  const source = normalizeSource(req.nextUrl.searchParams.get("s"));
  const userAgent = req.headers.get("user-agent");

  // Non-blocking: tracking failure must never break contact download.
  try {
    await recordEventSafe({
      brandId: String(brand._id),
      type: "save_contact",
      source,
      userAgent,
    });
  } catch (err) {
    console.error("[vcard] non-fatal tracking error:", err);
  }

  const vcf = buildVCard({
    name: brand.name,
    phone: brand.phone,
    email: brand.email,
    address: brand.address,
    instagramUrl: brand.instagramUrl,
  });

  const filename = toSafeFilename(brand.name);

  return new NextResponse(vcf, {
    status: 200,
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
