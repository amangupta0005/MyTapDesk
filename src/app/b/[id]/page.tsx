import { redirect } from "next/navigation";
import { MapPin } from "lucide-react";
import { connectToDatabase } from "@/lib/mongodb";
import { Brand } from "@/models/Brand";
import { normalizeSource } from "@/lib/tracking";
import { UnavailableCard } from "@/components/public/UnavailableCard";
import { BrandProfileActions } from "@/components/public/BrandProfileActions";

export const dynamic = "force-dynamic";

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

  const themeColor = brand.themeColor || "#1a73e8";
  const initials = brand.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8">
      <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md">
        <div
          className="h-2 w-full"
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
                className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl text-2xl font-bold text-white shadow-xs"
                style={{ backgroundColor: themeColor }}
              >
                {initials || "B"}
              </div>
            )}

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {brand.name}
            </h1>

            {brand.address && (
              <p className="mt-1.5 flex items-center justify-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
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
      </div>
    </main>
  );
}
