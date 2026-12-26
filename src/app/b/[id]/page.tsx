import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MapPin } from "lucide-react";
import { connectToDatabase } from "@/lib/mongodb";
import { Brand } from "@/models/Brand";
import { normalizeSource } from "@/lib/tracking";
import { UnavailableCard } from "@/components/public/UnavailableCard";
import { BrandProfileActions } from "@/components/public/BrandProfileActions";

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
      .select("name logoUrl status")
      .lean();
    if (brand && brand.status === "active") {
      const iconUrl = brand.logoUrl || "/images/logo-light.png";
      return {
        title: `${brand.name} — MyTapDesk`,
        icons: {
          icon: iconUrl,
          apple: iconUrl,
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
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f1f5f9] px-4 py-8 text-slate-900">
      <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
        {/* Signature brand color accent bar */}
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: themeColor }}
          aria-hidden="true"
        />

        <div className="p-7">
          <div className="mb-6 flex flex-col items-center text-center">
            {brand.logoUrl ? (
              <div className="mb-4 h-20 w-20 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div
                className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-2xl font-bold text-slate-900 shadow-xs"
              >
                {initials || "B"}
              </div>
            )}

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {brand.name}
            </h1>

            {brand.address && (
              <p className="mt-1.5 max-w-[290px] text-center text-xs leading-relaxed text-slate-500">
                <MapPin className="mr-1 -mt-0.5 inline h-3.5 w-3.5 text-slate-400" />
                <span>{brand.address}</span>
              </p>
            )}

            <p className="mt-2 text-sm text-slate-500">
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
        <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50/80 px-4 py-3">
          <span className="text-[11px] font-medium text-slate-400">Powered by</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-light.png"
            alt="MyTapDesk"
            className="h-5 w-auto object-contain opacity-90"
          />
        </div>
      </div>
    </main>
  );
}
