"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface DailyPoint {
  date: string;
  label: string;
  taps: number;
  nfc?: number;
  qr?: number;
}

interface SourcePoint {
  name: string;
  value: number;
  color: string;
}

interface ButtonPoint {
  key: string;
  label: string;
  count: number;
}

export function BrandAnalyticsCharts({
  dailyTaps,
  sourceSplit,
  buttonCounts,
}: {
  dailyTaps: DailyPoint[];
  sourceSplit: SourcePoint[];
  buttonCounts: ButtonPoint[];
}) {
  const totalSourceTaps = sourceSplit.reduce((sum, s) => sum + s.value, 0);
  const maxButtonCount = Math.max(1, ...buttonCounts.map((b) => b.count));

  const hasStackedData = dailyTaps.some((d) => (d.nfc ?? 0) > 0 || (d.qr ?? 0) > 0);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Daily taps chart — stacked NFC (blue) vs QR (emerald) */}
      <div className="rounded-2xl border border-[#232a38] bg-[#131720] p-5 lg:col-span-2">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">Tap Trend &amp; Source</h2>
            <p className="text-xs text-slate-400">
              Last {dailyTaps.length} days (Asia/Kolkata)
            </p>
          </div>
          {hasStackedData && (
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0044ff]" />
                NFC
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e]" />
                QR
              </span>
            </div>
          )}
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyTaps} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2533" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
                contentStyle={{
                  backgroundColor: "#0b0d12",
                  borderRadius: 12,
                  border: "1px solid #2a3242",
                  color: "#f8fafc",
                  fontSize: 12,
                }}
                labelStyle={{ color: "#94a3b8", marginBottom: 4 }}
              />
              {hasStackedData ? (
                <>
                  <Bar
                    dataKey="nfc"
                    name="NFC Taps"
                    stackId="a"
                    fill="#0044ff"
                    radius={[0, 0, 4, 4]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="qr"
                    name="QR Taps"
                    stackId="a"
                    fill="#22c55e"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                </>
              ) : (
                <Bar
                  dataKey="taps"
                  name="Taps"
                  fill="#0044ff"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* NFC vs QR split */}
      <div className="rounded-2xl border border-[#232a38] bg-[#131720] p-5">
        <h2 className="text-base font-semibold text-white">NFC vs QR</h2>
        <p className="mb-4 text-xs text-slate-400">Tap source breakdown</p>

        {totalSourceTaps === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-[#2a3242] bg-[#0b0d12] text-sm text-slate-500">
            No taps recorded yet
          </div>
        ) : (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sourceSplit.filter((s) => s.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                  stroke="none"
                >
                  {sourceSplit
                    .filter((s) => s.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b0d12",
                    borderRadius: 12,
                    border: "1px solid #2a3242",
                    color: "#f8fafc",
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mt-3 space-y-2">
          {sourceSplit.map((item) => (
            <div key={item.name} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-300">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
              </span>
              <span className="font-semibold text-white">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Customer Actions / Clicks per button */}
      <div className="rounded-2xl border border-[#232a38] bg-[#131720] p-5 lg:col-span-3">
        <h2 className="text-base font-semibold text-white">Customer Actions</h2>
        <p className="mb-4 text-xs text-slate-400">
          Profile page views and clicks per button
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {buttonCounts.map((btn) => {
            const pct = Math.round((btn.count / maxButtonCount) * 100);
            const barColor =
              btn.key === "review_click"
                ? "#0044ff"
                : btn.key === "whatsapp_click"
                ? "#22c55e"
                : btn.key === "instagram_click"
                ? "#ec4899"
                : btn.key === "save_contact"
                ? "#8b5cf6"
                : btn.key === "call_click"
                ? "#f59e0b"
                : "#64748b";
            return (
              <div
                key={btn.key}
                className="rounded-xl border border-[#232a38] bg-[#0b0d12] p-3.5"
              >
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-300">{btn.label}</span>
                  <span className="font-bold text-white">{btn.count}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#181d28]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${btn.count > 0 ? Math.max(6, pct) : 0}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
