import Link from "next/link";
import { BarChart3, MousePointerClick, Pencil, Plus, QrCode, SmartphoneNfc, Star } from "lucide-react";
import { connectToDatabase } from "@/lib/mongodb";
import { formatIST, getISTDayStartUTC } from "@/lib/time";
import { Brand } from "@/models/Brand";
import { Event } from "@/models/Event";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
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
        totalTaps: { $sum: { $cond: [{ $eq: ["$type", "tap"] }, 1, 0] } },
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

  const statsMap = new Map(statsRows.map((r) => [String(r._id), r]));

  const grandTotalTaps = statsRows.reduce((acc, r) => acc + (r.totalTaps ?? 0), 0);
  const grandTotalReviews = statsRows.reduce((acc, r) => acc + (r.reviewClicks ?? 0), 0);
  const grandTapsToday = statsRows.reduce((acc, r) => acc + (r.tapsToday ?? 0), 0);
  const activeCount = brands.filter((b) => b.status === "active").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Brands</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            All dates and &ldquo;Taps Today&rdquo; are shown in Asia/Kolkata (IST).
          </p>
        </div>
        <Link
          href="/admin/brands/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0044ff] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#0044ff]/25 transition hover:bg-[#1a56ff]"
        >
          <Plus className="h-4 w-4" />
          Add Brand
        </Link>
      </div>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#232a38] bg-[#131720] p-5">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-400">
            <span>Total Taps</span>
            <SmartphoneNfc className="h-4 w-4 text-[#3b82f6]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{grandTotalTaps}</span>
            <span className="text-xs font-medium text-emerald-400">
              +{grandTapsToday} today
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#232a38] bg-[#131720] p-5">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-400">
            <span>Review Clicks</span>
            <Star className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{grandTotalReviews}</span>
            <span className="text-xs text-slate-400">Google CTAs</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#232a38] bg-[#131720] p-5">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-400">
            <span>Active Brands</span>
            <QrCode className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{activeCount}</span>
            <span className="text-xs text-slate-400">of {brands.length} total</span>
          </div>
        </div>
      </div>

      {brands.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2a3242] bg-[#131720] p-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0044ff]/15 text-[#3b82f6]">
            <MousePointerClick className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-white">No brands yet</h2>
          <p className="mt-1 text-sm text-slate-400">
            Add your first pilot brand to generate NFC &amp; QR URLs.
          </p>
          <Link
            href="/admin/brands/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0044ff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a56ff]"
          >
            <Plus className="h-4 w-4" />
            Add First Brand
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#232a38] bg-[#131720]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px] text-left text-sm">
              <thead className="border-b border-[#232a38] bg-[#0f131b] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Brand</th>
                  <th className="px-3 py-3.5">ID</th>
                  <th className="px-3 py-3.5">Mode</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="px-3 py-3.5 text-right">Total Taps</th>
                  <th className="px-3 py-3.5 text-right">NFC Taps</th>
                  <th className="px-3 py-3.5 text-right">QR Taps</th>
                  <th className="px-3 py-3.5 text-right">Review Clicks</th>
                  <th className="px-3 py-3.5 text-right">Taps Today</th>
                  <th className="px-3 py-3.5">Last Tap (IST)</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2533]">
                {brands.map((brand) => {
                  const s = statsMap.get(String(brand._id));
                  const initials = brand.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() || "")
                    .join("");
                  return (
                    <tr key={brand.publicId} className="transition hover:bg-[#181d28]/80">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {brand.logoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={brand.logoUrl}
                              alt={brand.name}
                              className="h-9 w-9 shrink-0 rounded-lg border border-[#2a3242] bg-[#0b0d12] object-cover"
                            />
                          ) : (
                            <div
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#2a3242] text-xs font-bold text-white"
                              style={{ backgroundColor: brand.themeColor || "#0044ff" }}
                            >
                              {initials || "B"}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-white">{brand.name}</div>
                            {brand.standPlacement && (
                              <div className="text-xs text-slate-400">
                                {brand.standPlacement}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <code className="rounded-md border border-[#2a3242] bg-[#0b0d12] px-1.5 py-0.5 font-mono text-xs text-slate-300">
                          {brand.slug || brand.publicId}
                        </code>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="inline-flex rounded-full border border-[#2a3242] bg-[#181d28] px-2.5 py-0.5 text-xs font-medium capitalize text-slate-300">
                          {brand.mode}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={
                            brand.status === "active"
                              ? "inline-flex rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30"
                              : "inline-flex rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-400 ring-1 ring-amber-500/30"
                          }
                        >
                          {brand.status}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-right font-semibold text-white">
                        {s?.totalTaps ?? 0}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-[#60a5fa]">
                        {s?.nfcTaps ?? 0}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-emerald-400">
                        {s?.qrTaps ?? 0}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-slate-200">
                        {s?.reviewClicks ?? 0}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-slate-200">
                        {s?.tapsToday ?? 0}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap text-xs text-slate-400">
                        {formatIST(s?.lastTapAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/brands/${brand.publicId}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#2a3242] bg-[#181d28] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#3b465c] hover:bg-[#1f2635] hover:text-white"
                          >
                            <BarChart3 className="h-3.5 w-3.5 text-[#60a5fa]" />
                            Analytics
                          </Link>
                          <Link
                            href={`/admin/brands/${brand.publicId}/edit`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#2a3242] bg-[#181d28] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#3b465c] hover:bg-[#1f2635] hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5 text-slate-400" />
                            Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
