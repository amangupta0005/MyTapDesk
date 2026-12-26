"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { ThemeToggle } from "@/components/admin/ThemeToggle";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Invalid password");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0d12] px-4 py-12">
      <div className="fixed right-4 top-4 z-10">
        <ThemeToggle />
      </div>
      {/* Subtle electric blue glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#0044ff]/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-sm rounded-2xl border border-[#232a38] bg-[#131720] p-8 shadow-2xl">
        <div className="mb-7 flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-dark.png?v=2"
            alt="MyTapDesk"
            className="logo-for-dark mb-4 h-12 w-auto object-contain"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-light.png?v=2"
            alt="MyTapDesk"
            className="logo-for-light mb-4 h-12 w-auto object-contain"
          />
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Admin Sign In
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage your NFC &amp; QR review stands
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-400"
            >
              <Lock className="h-3.5 w-3.5" />
              Admin Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full rounded-xl border border-[#2a3242] bg-[#0b0d12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#0044ff] focus:ring-2 focus:ring-[#0044ff]/25"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#0044ff] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#0044ff]/20 transition hover:bg-[#1a56ff] disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
