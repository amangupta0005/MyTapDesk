import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { connectToDatabase } from "@/lib/mongodb";
import { getPublicBaseUrl } from "@/lib/env";
import {
  ASIA_KOLKATA_TZ,
  formatISTDateOnly,
  formatISTTimeOnly,
  formatShortISTDay,
  getISTDayStartUTC,
  getRecentISTDateKeys,
} from "@/lib/time";
import { Brand } from "@/models/Brand";
import { Event } from "@/models/Event";
import { BrandAnalyticsCharts } from "@/components/admin/BrandAnalyticsCharts";
import { BrandShareCard } from "@/components/admin/BrandShareCard";
import { RecentEventsTable } from "@/components/admin/RecentEventsTable";

export const dynamic = "force-dynamic";

export default async function BrandAnalyticsPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  await connectToDatabase();

  const brand = await Brand.findOne({ publicId: publicId.toLowerCase() }).lean();
  if (!brand) {
    notFound();
  }

  const brandId = brand._id;
  const days = 14;
  const dateKeys = getRecentISTDateKeys(days);
  const rangeStart = new Date(Date.now() - (days + 1) * 24 * 60 * 60 * 1000);
  const todayStartUTC = getISTDayStartUTC();

  const [dailyRows, buttonRows, sourceRows, tapsToday, recentEvents] = await Promise.all([
    Event.aggregate<{ _id: string; count: number }>([
      { $match: { brandId, type: "tap", createdAt: { $gte: rangeStart } } },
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
    Event.countDocuments({
      brandId,
      type: "tap",
      createdAt: { $gte: todayStartUTC },
    }),
    Event.find({ brandId })
      .sort({ createdAt: -1 })
      .limit(50)
      .select("type source deviceType createdAt")
      .lean(),
  ]);

  const dailyMap = new Map(dailyRows.map((r) => [r._id, r.count]));
  const dailyTaps = dateKeys.map((date) => ({
    date,
    label: formatShortISTDay(date),
    taps: dailyMap.get(date) ?? 0,
  }));

  const countMap = new Map(buttonRows.map((r) => [r._id, r.count]));
  const sourceMap = new Map(sourceRows.map((r) => [r._id, r.count]));

  const totalTaps = countMap.get("tap") ?? 0;
  const reviewClicks = countMap.get("review_click") ?? 0;
  const nfcTaps = sourceMap.get("nfc") ?? 0;
  const qrTaps = sourceMap.get("qr") ?? 0;

  const sourceSplit = [
    { name: "NFC", value: nfcTaps, color: "#0f172a" },
    { name: "QR", value: qrTaps, color: "#2563eb" },
    {
      name: "Other",
      value: (sourceMap.get("direct") ?? 0) + (sourceMap.get("unknown") ?? 0),
      color: "#94a3b8",
    },
  ];

  const buttonCounts = [
    { key: "review_click", label: "Rate us on Google", count: reviewClicks },
    { key: "save_contact", label: "Save Contact", count: countMap.get("save_contact") ?? 0 },
    { key: "call_click", label: "Call", count: countMap.get("call_click") ?? 0 },
    { key: "whatsapp_click", label: "WhatsApp", count: countMap.get("whatsapp_click") ?? 0 },
    { key: "instagram_click", label: "Instagram", count: countMap.get("instagram_click") ?? 0 },
    { key: "page_view", label: "Profile Page Views", count: countMap.get("page_view") ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to brands
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">{brand.name}</h1>
            <span
              className={
                brand.status === "active"
                  ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200"
                  : "inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200"
              }
            >
              {brand.status}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
              {brand.mode} mode
            </span>
          </div>
          {brand.standPlacement && (
            <p className="mt-0.5 text-xs text-slate-500">
              Stand placement: {brand.standPlacement}
            </p>
          )}
        </div>

        <Link
          href={`/admin/brands/${brand.publicId}/edit`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Pencil className="h-4 w-4" />
          Edit Brand
        </Link>
      </div>

      {/* Summary KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Total Taps</div>
          <div className="mt-1 text-3xl font-bold text-slate-900">{totalTaps}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Taps Today (IST)</div>
          <div className="mt-1 text-3xl font-bold text-slate-900">{tapsToday}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Google Review Clicks</div>
          <div className="mt-1 text-3xl font-bold text-slate-900">{reviewClicks}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">NFC / QR Split</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {nfcTaps} <span className="text-sm font-normal text-slate-400">/</span> {qrTaps}
          </div>
        </div>
      </div>

      <BrandAnalyticsCharts
        dailyTaps={dailyTaps}
        sourceSplit={sourceSplit}
        buttonCounts={buttonCounts}
      />

      <BrandShareCard
        publicId={brand.publicId}
        slug={brand.slug}
        name={brand.name}
        baseUrl={getPublicBaseUrl()}
      />

      {/* Recent Events */}
      <RecentEventsTable
        events={recentEvents.map((ev) => ({
          _id: String(ev._id),
          type: ev.type,
          source: ev.source,
          deviceType: ev.deviceType,
          dateIST: formatISTDateOnly(ev.createdAt),
          timeIST: formatISTTimeOnly(ev.createdAt),
        }))}
      />
    </div>
  );
}
