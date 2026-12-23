import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { ASIA_KOLKATA_TZ, getRecentISTDateKeys } from "@/lib/time";
import { Brand } from "@/models/Brand";
import { Event } from "@/models/Event";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ publicId: string }> }
) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  const { publicId } = await context.params;
  const daysParam = Number(req.nextUrl.searchParams.get("days") || "14");
  const days = Number.isFinite(daysParam) && daysParam > 0 && daysParam <= 90 ? daysParam : 14;

  try {
    await connectToDatabase();
    const brand = await Brand.findOne({ publicId: publicId.toLowerCase() }).lean();
    if (!brand) {
      return NextResponse.json({ error: "Brand not found" }, { status: 404 });
    }

    const brandId = brand._id;
    const dateKeys = getRecentISTDateKeys(days);
    const rangeStart = new Date(Date.now() - (days + 1) * 24 * 60 * 60 * 1000);

    const [dailyRows, buttonRows, sourceRows, recentEvents] = await Promise.all([
      Event.aggregate<{ _id: string; count: number }>([
        {
          $match: {
            brandId,
            type: "tap",
            createdAt: { $gte: rangeStart },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: ASIA_KOLKATA_TZ,
              },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      Event.aggregate<{ _id: string; count: number }>([
        { $match: { brandId } },
        { $group: { _id: "$type", count: { $sum: 1 } } },
      ]),
      Event.aggregate<{ _id: string; count: number }>([
        { $match: { brandId, type: "tap" } },
        { $group: { _id: "$source", count: { $sum: 1 } } },
      ]),
      Event.find({ brandId })
        .sort({ createdAt: -1 })
        .limit(50)
        .select("type source deviceType createdAt")
        .lean(),
    ]);

    const dailyMap = new Map(dailyRows.map((r) => [r._id, r.count]));
    const dailyTaps = dateKeys.map((date) => ({
      date,
      taps: dailyMap.get(date) ?? 0,
    }));

    const buttonCounts: Record<string, number> = {
      tap: 0,
      page_view: 0,
      review_click: 0,
      save_contact: 0,
      call_click: 0,
      whatsapp_click: 0,
      instagram_click: 0,
    };
    for (const row of buttonRows) {
      buttonCounts[row._id] = row.count;
    }

    const sourceSplit: Record<string, number> = {
      nfc: 0,
      qr: 0,
      direct: 0,
      unknown: 0,
    };
    for (const row of sourceRows) {
      sourceSplit[row._id] = row.count;
    }

    return NextResponse.json({
      brand: {
        publicId: brand.publicId,
        name: brand.name,
        status: brand.status,
        mode: brand.mode,
      },
      dailyTaps,
      buttonCounts,
      sourceSplit,
      recentEvents: recentEvents.map((ev) => ({
        _id: String(ev._id),
        type: ev.type,
        source: ev.source,
        deviceType: ev.deviceType,
        createdAt: ev.createdAt,
      })),
    });
  } catch (err) {
    console.error("[GET /api/admin/brands/[publicId]/analytics] error:", err);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}
