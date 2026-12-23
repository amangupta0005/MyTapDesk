import Link from "next/link";
import { BarChart3, Pencil, Plus } from "lucide-react";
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Brands</h1>
          <p className="text-sm text-slate-500">
            All dates and &ldquo;Taps Today&rdquo; are shown in Asia/Kolkata (IST).
          </p>
        </div>
        <Link
          href="/admin/brands/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Add Brand
        </Link>
      </div>

      {brands.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">No brands yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Add your first pilot brand to generate NFC &amp; QR URLs.
          </p>
          <Link
            href="/admin/brands/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Add First Brand
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Brand</th>
                  <th className="px-3 py-3">ID</th>
                  <th className="px-3 py-3">Mode</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Total Taps</th>
                  <th className="px-3 py-3 text-right">NFC Taps</th>
                  <th className="px-3 py-3 text-right">QR Taps</th>
                  <th className="px-3 py-3 text-right">Review Clicks</th>
                  <th className="px-3 py-3 text-right">Taps Today</th>
                  <th className="px-3 py-3">Last Tap (IST)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {brands.map((brand) => {
                  const s = statsMap.get(String(brand._id));
                  return (
                    <tr key={brand.publicId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          {brand.logoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={brand.logoUrl}
                              alt={brand.name}
                              className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                            />
                          ) : null}
                          <div>
                            <div className="font-semibold text-slate-900">{brand.name}</div>
                            {brand.standPlacement && (
                              <div className="text-xs text-slate-500">
                                {brand.standPlacement}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
                          {brand.publicId}
                        </code>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                          {brand.mode}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={
                            brand.status === "active"
                              ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200"
                              : "inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200"
                          }
                        >
                          {brand.status}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-right font-semibold text-slate-900">
                        {s?.totalTaps ?? 0}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-slate-700">
                        {s?.nfcTaps ?? 0}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-slate-700">
                        {s?.qrTaps ?? 0}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-slate-800">
                        {s?.reviewClicks ?? 0}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-slate-800">
                        {s?.tapsToday ?? 0}
                      </td>
                      <td className="px-3 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {formatIST(s?.lastTapAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/brands/${brand.publicId}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                            Analytics
                          </Link>
                          <Link
                            href={`/admin/brands/${brand.publicId}/edit`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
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
