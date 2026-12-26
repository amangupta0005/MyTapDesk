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
  tap: "bg-[#0044ff]/20 text-[#60a5fa] ring-1 ring-[#0044ff]/40",
  page_view: "bg-slate-500/15 text-slate-300 ring-1 ring-slate-500/30",
  review_click: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
  save_contact: "bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30",
  call_click: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30",
  whatsapp_click: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
  instagram_click: "bg-pink-500/15 text-pink-300 ring-1 ring-pink-500/30",
};

const SOURCE_BADGE_STYLES: Record<string, string> = {
  nfc: "bg-[#0044ff] text-white",
  qr: "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40",
  direct: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30",
  unknown: "bg-[#181d28] text-slate-400 ring-1 ring-[#2a3242]",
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
    <div className="overflow-hidden rounded-2xl border border-[#232a38] bg-[#131720]">
      <div className="space-y-3 border-b border-[#232a38] px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-white">Recent Activity</h2>
          <p className="text-xs text-slate-400">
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
                    ? "inline-flex items-center gap-1.5 rounded-full bg-[#0044ff] px-3 py-1 text-xs font-medium text-white transition"
                    : "inline-flex items-center gap-1.5 rounded-full border border-[#2a3242] bg-[#0b0d12] px-3 py-1 text-xs font-medium text-slate-400 transition hover:border-[#3b465c] hover:text-white"
                }
              >
                <span>{tab.label}</span>
                <span
                  className={
                    active
                      ? "rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold"
                      : "rounded-full bg-[#181d28] px-1.5 py-0.5 text-[10px] font-semibold text-slate-400"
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
        <div className="p-8 text-center text-sm text-slate-500">
          No {selectedType === "all" ? "" : `${EVENT_LABELS[selectedType] ?? selectedType} `}
          events recorded for this brand yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[#232a38] bg-[#0f131b] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="w-12 px-4 py-3">#</th>
                <th className="px-4 py-3">Event Type</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">Date (IST)</th>
                <th className="px-4 py-3">Time (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e2533]">
              {filtered.map((ev, index) => (
                <tr key={ev._id} className="transition hover:bg-[#181d28]/70">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        EVENT_BADGE_STYLES[ev.type] ??
                        "bg-slate-500/15 text-slate-300 ring-1 ring-slate-500/30"
                      }`}
                    >
                      {EVENT_LABELS[ev.type] ?? ev.type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                        SOURCE_BADGE_STYLES[ev.source] ??
                        "bg-[#181d28] text-slate-400 ring-1 ring-[#2a3242]"
                      }`}
                    >
                      {ev.source}
                    </span>
                  </td>
                  <td className="px-4 py-3 capitalize text-slate-300">
                    {ev.deviceType}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-400">
                    {ev.dateIST}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs font-medium text-slate-200">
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
