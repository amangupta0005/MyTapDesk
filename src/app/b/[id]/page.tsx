import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connectToDatabase } from "@/lib/mongodb";
import { Brand } from "@/models/Brand";
import { normalizeSource } from "@/lib/tracking";
import { UnavailableCard } from "@/components/public/UnavailableCard";
import { ThemeToggle } from "@/components/admin/ThemeToggle";
import { BrandProfileShowcase } from "@/components/public/BrandProfileShowcase";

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
          icon: "/images/logo-dark.png?v=2",
          apple: "/images/logo-dark.png?v=2",
        },
      };
    }
  } catch {
    // Fall back to default metadata
  }
  return {
    title: "MyTapDesk",
    icons: {
      icon: "/images/logo-dark.png?v=2",
      apple: "/images/logo-dark.png?v=2",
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
  const routeKey = brand.slug || brand.publicId;

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#0b0d12] px-4 py-12 text-slate-100">
      {/* Ambient floating glow orbs */}
      <div
        className="mtd-orb-a pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full opacity-35 blur-3xl sm:h-[420px] sm:w-[420px]"
        style={{ backgroundColor: themeColor }}
        aria-hidden="true"
      />
      <div
        className="mtd-orb-b pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-emerald-500 opacity-25 blur-3xl sm:h-[420px] sm:w-[420px]"
        aria-hidden="true"
      />

      {/* Corner chrome */}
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

      <BrandProfileShowcase
        publicId={brand.publicId}
        routeKey={routeKey}
        name={brand.name}
        logoUrl={brand.logoUrl}
        address={brand.address}
        locationUrl={brand.locationUrl}
        source={source}
        themeColor={themeColor}
        googleReviewUrl={brand.googleReviewUrl}
        phone={brand.phone}
        whatsapp={brand.whatsapp}
        instagramUrl={brand.instagramUrl}
      />
    </main>
  );
}
