import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { generatePublicId } from "@/lib/id";
import { brandCreateSchema, normalizeSlug } from "@/lib/validation";
import { getISTDayStartUTC } from "@/lib/time";
import { Brand } from "@/models/Brand";
import { Event } from "@/models/Event";

export const dynamic = "force-dynamic";

export async function GET() {
  const authError = await requireAdminApi();
  if (authError) return authError;

  try {
    await connectToDatabase();
    const brands = await Brand.find().sort({ createdAt: -1 }).lean();
    const todayStartUTC = getISTDayStartUTC();

    const statsRows = await Event.aggregate<{
      _id: string;
      nfcTaps: number;
      qrTaps: number;
      totalTaps: number;
      reviewClicks: number;
      tapsToday: number;
      lastTapAt: Date | null;
    }>([
      {
        $group: {
          _id: "$brandId",
          nfcTaps: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ["$type", "tap"] }, { $eq: ["$source", "nfc"] }] },
                1,
                0,
              ],
            },
          },
          qrTaps: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ["$type", "tap"] }, { $eq: ["$source", "qr"] }] },
                1,
                0,
              ],
            },
          },
          totalTaps: {
            $sum: { $cond: [{ $eq: ["$type", "tap"] }, 1, 0] },
          },
          reviewClicks: {
            $sum: { $cond: [{ $eq: ["$type", "review_click"] }, 1, 0] },
          },
          tapsToday: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "tap"] },
                    { $gte: ["$createdAt", todayStartUTC] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          lastTapAt: {
            $max: { $cond: [{ $eq: ["$type", "tap"] }, "$createdAt", null] },
          },
        },
      },
    ]);

    const statsMap = new Map(statsRows.map((row) => [String(row._id), row]));

    const items = brands.map((b) => {
      const s = statsMap.get(String(b._id));
      return {
        ...b,
        _id: String(b._id),
        stats: {
          nfcTaps: s?.nfcTaps ?? 0,
          qrTaps: s?.qrTaps ?? 0,
          totalTaps: s?.totalTaps ?? 0,
          reviewClicks: s?.reviewClicks ?? 0,
          tapsToday: s?.tapsToday ?? 0,
          lastTapAt: s?.lastTapAt ?? null,
        },
      };
    });

    return NextResponse.json({ brands: items });
  } catch (err) {
    console.error("[GET /api/admin/brands] error:", err);
    return NextResponse.json({ error: "Failed to load brands" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  try {
    const body = await req.json().catch(() => null);
    const parsed = brandCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // If no slug was provided explicitly, auto-generate one from the brand name.
    const autoSlugBase = !parsed.data.slug ? normalizeSlug(parsed.data.name) : undefined;
    let resolvedSlug = parsed.data.slug;
    if (!resolvedSlug && autoSlugBase && autoSlugBase.length >= 2) {
      const taken = await Brand.exists({ slug: autoSlugBase });
      resolvedSlug = taken ? `${autoSlugBase}-${generatePublicId().slice(0, 3)}` : autoSlugBase;
    }

    // Retry publicId generation up to 5 times on unique index collision (code 11000).
    for (let attempt = 0; attempt < 5; attempt++) {
      const publicId = generatePublicId();
      try {
        const created = await Brand.create({
          ...parsed.data,
          ...(resolvedSlug ? { slug: resolvedSlug } : {}),
          publicId,
        });
        return NextResponse.json({ brand: created }, { status: 201 });
      } catch (err: unknown) {
        const mongoErr = err as { code?: number; keyPattern?: Record<string, number> };
        if (mongoErr?.code === 11000) {
          if (mongoErr.keyPattern?.slug) {
            return NextResponse.json(
              {
                error: "This custom URL name is already taken by another brand.",
                fieldErrors: { slug: ["This custom URL name is already in use."] },
              },
              { status: 409 }
            );
          }
          if (attempt < 4) {
            continue;
          }
        }
        throw err;
      }
    }

    return NextResponse.json(
      { error: "Could not allocate a unique brand ID. Please retry." },
      { status: 500 }
    );
  } catch (err) {
    console.error("[POST /api/admin/brands] error:", err);
    return NextResponse.json({ error: "Failed to create brand" }, { status: 500 });
  }
}
