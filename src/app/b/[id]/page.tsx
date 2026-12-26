import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  MapPin,
  Phone,
  QrCode,
  Share2,
  Star,
  UserPlus,
  Wifi,
} from "lucide-react";
import { connectToDatabase } from "@/lib/mongodb";
import { Brand } from "@/models/Brand";
import { normalizeSource } from "@/lib/tracking";
import { UnavailableCard } from "@/components/public/UnavailableCard";
import { BrandProfileActions } from "@/components/public/BrandProfileActions";
import { ThemeToggle } from "@/components/admin/ThemeToggle";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const key = id.trim().toLowerCase();
  try {
    await connectToDatabase();
    const brand = await Brand.findOne({ $or: [{ publicId: key }, { slug: key }] })
      .select("name status")
      .lean();
    if (brand && brand.status === "active") {
      return {
        title: `${brand.name} — MyTapDesk`,
        icons: {
          icon: "/images/logo-light.png",
          apple: "/images/logo-light.png",
        },
      };
    }
  } catch {
    // Fall back to default metadata
  }
  return {
    title: "MyTapDesk",
    icons: {
      icon: "/images/logo-light.png",
      apple: "/images/logo-light.png",
    },
  };
}

export default async function BrandProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ s?: string }>;
}) {
  const { id } = await params;
  const { s } = await searchParams;
  const publicId = id.trim().toLowerCase();
  const source = normalizeSource(s);

  let brand = null;
  try {
    await connectToDatabase();
    brand = await Brand.findOne({
      $or: [{ publicId }, { slug: publicId }],
    }).lean();
  } catch (err) {
    console.error("[profile] DB lookup failed:", err);
  }

  if (!brand || brand.status !== "active") {
    return <UnavailableCard />;
  }

  // Honor "direct" mode on /b/[id] as well so editing a brand to Direct
  // immediately redirects to the Google Review link everywhere.
  if (brand.mode === "direct") {
    redirect(brand.googleReviewUrl);
  }

  const themeColor = brand.themeColor || "#0044ff";
  const initials = brand.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#0b0d12] px-4 py-12 text-slate-100">
      {/* Ambient floating glow orbs (merged glassmorphism design) */}
      <div
        className="mtd-orb-a pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full opacity-35 blur-3xl sm:h-[420px] sm:w-[420px]"
        style={{ backgroundColor: themeColor }}
        aria-hidden="true"
      />
      <div
        className="mtd-orb-b pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-emerald-500 opacity-25 blur-3xl sm:h-[420px] sm:w-[420px]"
        aria-hidden="true"
      />

      {/* Corner chrome (subtle SaaS frame) */}
      <div className="pointer-events-none fixed left-5 top-5 z-10 hidden items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400/80 sm:flex">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: themeColor }} />
        <span>Digital Profile</span>
      </div>

      <div className="fixed right-4 top-4 z-20 sm:right-5 sm:top-5">
        <ThemeToggle />
      </div>

      <div className="pointer-events-none fixed bottom-5 left-5 z-10 hidden items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400/70 sm:flex">
        <span className="h-1.5 w-1.5 rounded-full bg-[#0044ff]" />
        <span>Scan or Tap to Save</span>
      </div>

      <div className="pointer-events-none fixed bottom-5 right-5 z-10 hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400/70 sm:block">
        Powered by My Tap Desk
      </div>

      {/* Main layout with floating desktop side cards */}
      <div className="relative z-10 flex w-full max-w-5xl items-center justify-center gap-10 lg:justify-between">
        {/* Left decorative card (desktop only) */}
        <aside
          className="mtd-side-float-left mtd-side-card hidden w-56 shrink-0 flex-col rounded-2xl p-4 lg:flex"
          aria-hidden="true"
        >
          <div className="mb-3 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            <span>Tap &amp; Connect</span>
            <Wifi className="h-3.5 w-3.5 rotate-90 text-[#60a5fa]" />
          </div>
          <div className="flex h-24 items-center justify-center rounded-xl border border-[#2a3242] bg-[#181d28]/70">
            <QrCode className="h-10 w-10 text-[#60a5fa]" />
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="h-1.5 w-28 rounded-full bg-slate-500/25" />
            <div className="h-1.5 w-20 rounded-full bg-slate-500/15" />
          </div>
        </aside>

        {/* Center Brand Profile Glass Card */}
        <div className="mtd-fade-up mtd-glass-card w-full max-w-sm overflow-hidden rounded-3xl">
          {/* Signature brand color accent bar */}
          <div
            className="h-1.5 w-full"
            style={{ backgroundColor: themeColor }}
            aria-hidden="true"
          />

          <div className="p-7">
            <div className="mb-6 flex flex-col items-center text-center">
              <div
                style={{ animationDelay: "60ms" }}
                className="mtd-fade-up mb-4"
              >
                {brand.logoUrl ? (
                  <div className="h-20 w-20 overflow-hidden rounded-2xl border border-[#2a3242] bg-white shadow-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={brand.logoUrl}
                      alt={brand.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-[#2a3242] bg-[#181d28] text-2xl font-bold text-white shadow-lg">
                    {initials || "B"}
                  </div>
                )}
              </div>

              <h1
                style={{ animationDelay: "100ms" }}
                className="mtd-fade-up text-2xl font-bold tracking-tight text-white"
              >
                {brand.name}
              </h1>

              {brand.address && (
                <p
                  style={{ animationDelay: "130ms" }}
                  className="mtd-fade-up mt-1.5 max-w-[290px] text-center text-xs leading-relaxed text-slate-400"
                >
                  <MapPin className="mr-1 -mt-0.5 inline h-3.5 w-3.5 text-slate-400" />
                  <span>{brand.address}</span>
                </p>
              )}

              <p
                style={{ animationDelay: "155ms" }}
                className="mtd-fade-up mt-2.5 text-sm text-slate-400"
              >
                Tap below to leave us a review or connect with us.
              </p>
            </div>

            <BrandProfileActions
              publicId={brand.publicId}
              source={source}
              themeColor={themeColor}
              googleReviewUrl={brand.googleReviewUrl}
              phone={brand.phone}
              whatsapp={brand.whatsapp}
              instagramUrl={brand.instagramUrl}
            />
          </div>

          {/* Footer */}
          <div className="mtd-glass-footer flex items-center justify-center gap-1.5 px-4 py-3">
            <span className="text-[11px] font-medium text-slate-400">Powered by</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-dark.png"
              alt="MyTapDesk"
              className="logo-for-dark h-7 w-auto object-contain opacity-95"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-light.png"
              alt="MyTapDesk"
              className="logo-for-light h-7 w-auto object-contain opacity-95"
            />
          </div>
        </div>

        {/* Right decorative card (desktop only) */}
        <aside
          className="mtd-side-float-right mtd-side-card hidden w-56 shrink-0 flex-col rounded-2xl p-4 lg:flex"
          aria-hidden="true"
        >
          <div className="mb-3 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            <span>Instant Access</span>
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex h-12 items-center justify-center rounded-xl border border-[#2a3242] bg-[#181d28]/70 text-amber-400">
              <Star className="h-4 w-4 fill-current" />
            </div>
            <div className="flex h-12 items-center justify-center rounded-xl border border-[#2a3242] bg-[#181d28]/70 text-[#60a5fa]">
              <UserPlus className="h-4 w-4" />
            </div>
            <div className="flex h-12 items-center justify-center rounded-xl border border-[#2a3242] bg-[#181d28]/70 text-slate-300">
              <Phone className="h-4 w-4" />
            </div>
            <div className="flex h-12 items-center justify-center rounded-xl border border-[#2a3242] bg-[#181d28]/70 text-emerald-400">
              <Share2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-500/20">
            <div className="h-full w-3/4 rounded-full bg-[#0044ff]" />
          </div>
        </aside>
      </div>
    </main>
  );
}
