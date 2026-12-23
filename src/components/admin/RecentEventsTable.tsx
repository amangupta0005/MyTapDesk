"use client";

import { useState } from "react";

export interface RecentEventRow {
  _id: string;
  type: string;
  source: string;
  deviceType: string;
  dateIST: string;
  timeIST: string;
}

const EVENT_TYPES = [
  { key: "all", label: "All" },
  { key: "tap", label: "Tap" },
  { key: "page_view", label: "Page View" },
  { key: "review_click", label: "Google Review" },
  { key: "save_contact", label: "Save Contact" },
  { key: "call_click", label: "Call" },
  { key: "whatsapp_click", label: "WhatsApp" },
  { key: "instagram_click", label: "Instagram" },
] as const;

const EVENT_LABELS: Record<string, string> = {
  tap: "Tap",
  page_view: "Page View",
  review_click: "Google Review Click",
  save_contact: "Save Contact (.vcf)",
  call_click: "Call Click",
  whatsapp_click: "WhatsApp Click",
  instagram_click: "Instagram Click",
};

const EVENT_BADGE_STYLES: Record<string, string> = {
  tap: "bg-slate-900 text-white",
  page_view: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
  review_click: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  save_contact: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  call_click: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  whatsapp_click: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  instagram_click: "bg-pink-50 text-pink-700 ring-1 ring-pink-200",
};

const SOURCE_BADGE_STYLES: Record<string, string> = {
  nfc: "bg-slate-900 text-white",
  qr: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  direct: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  unknown: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
};

export function RecentEventsTable({ events }: { events: RecentEventRow[] }) {
  const [selectedType, setSelectedType] = useState<string>("all");

  const filtered =
    selectedType === "all"
      ? events
      : events.filter((ev) => ev.type === selectedType);

  const countFor = (key: string) =>
    key === "all" ? events.length : events.filter((ev) => ev.type === key).length;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-200 px-5 py-4 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Recent Events</h2>
          <p className="text-xs text-slate-500">
            Latest 50 events for this brand (Asia/Kolkata time)
          </p>
        </div>

        {/* Separate tabs per event type */}
        <div className="flex flex-wrap gap-1.5">
          {EVENT_TYPES.map((tab) => {
            const count = countFor(tab.key);
            const active = selectedType === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedType(tab.key)}
                className={
                  active
                    ? "inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white transition"
                    : "inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                }
              >
                <span>{tab.label}</span>
                <span
                  className={
                    active
                      ? "rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold"
                      : "rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500"
                  }
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-400">
          No {selectedType === "all" ? "" : `${EVENT_LABELS[selectedType] ?? selectedType} `}
          events recorded for this brand yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-12 px-4 py-3">#</th>
                <th className="px-4 py-3">Event Type</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">Date (IST)</th>
                <th className="px-4 py-3">Time (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((ev, index) => (
                <tr key={ev._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-xs font-mono text-slate-400">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        EVENT_BADGE_STYLES[ev.type] ??
                        "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
                      }`}
                    >
                      {EVENT_LABELS[ev.type] ?? ev.type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                        SOURCE_BADGE_STYLES[ev.source] ??
                        "bg-slate-100 text-slate-500 ring-1 ring-slate-200"
                      }`}
                    >
                      {ev.source}
                    </span>
                  </td>
                  <td className="px-4 py-3 capitalize text-slate-700">
                    {ev.deviceType}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                    {ev.dateIST}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                    {ev.timeIST}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
