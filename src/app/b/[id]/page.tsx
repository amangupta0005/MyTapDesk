import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MapPin } from "lucide-react";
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
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[#0b0d12] px-4 py-8 text-slate-100">
      <div className="fixed right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-[#232a38] bg-[#131720] shadow-2xl">
        {/* Signature brand color accent bar */}
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: themeColor }}
          aria-hidden="true"
        />

        <div className="p-7">
          <div className="mb-6 flex flex-col items-center text-center">
            {brand.logoUrl ? (
              <div className="mb-4 h-20 w-20 overflow-hidden rounded-2xl border border-[#2a3242] bg-[#0b0d12] shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl border border-[#2a3242] bg-[#181d28] text-2xl font-bold text-white shadow-xs">
                {initials || "B"}
              </div>
            )}

            <h1 className="text-2xl font-bold tracking-tight text-white">
              {brand.name}
            </h1>

            {brand.address && (
              <p className="mt-1.5 max-w-[290px] text-center text-xs leading-relaxed text-slate-400">
                <MapPin className="mr-1 -mt-0.5 inline h-3.5 w-3.5 text-slate-400" />
                <span>{brand.address}</span>
              </p>
            )}

            <p className="mt-2 text-sm text-slate-400">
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
        <div className="flex items-center justify-center gap-1.5 border-t border-[#232a38] bg-[#0f131b] px-4 py-3">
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
    </main>
  );
}
