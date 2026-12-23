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

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Daily taps chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Daily Taps (IST)</h2>
            <p className="text-xs text-slate-500">Last {dailyTaps.length} days</p>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyTaps} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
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
                cursor={{ fill: "#f1f5f9" }}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="taps" fill="#0f172a" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* NFC vs QR split */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">NFC vs QR</h2>
        <p className="mb-4 text-xs text-slate-500">Tap source breakdown</p>

        {totalSourceTaps === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-400">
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
                  paddingAngle={2}
                >
                  {sourceSplit
                    .filter((s) => s.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mt-3 space-y-2">
          {sourceSplit.map((item) => (
            <div key={item.name} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-600">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
              </span>
              <span className="font-semibold text-slate-900">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Clicks per button */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3">
        <h2 className="text-base font-semibold text-slate-900">Clicks per Button</h2>
        <p className="mb-4 text-xs text-slate-500">
          Profile page views and customer actions
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {buttonCounts.map((btn) => {
            const pct = Math.round((btn.count / maxButtonCount) * 100);
            return (
              <div
                key={btn.key}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3.5"
              >
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">{btn.label}</span>
                  <span className="font-bold text-slate-900">{btn.count}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-slate-900 transition-all"
                    style={{ width: `${btn.count > 0 ? Math.max(6, pct) : 0}%` }}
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
