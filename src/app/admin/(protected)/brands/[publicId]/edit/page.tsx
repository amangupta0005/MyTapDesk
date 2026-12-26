import { notFound } from "next/navigation";
import { connectToDatabase } from "@/lib/mongodb";
import { getPublicBaseUrl } from "@/lib/env";
import { Brand } from "@/models/Brand";
import { BrandForm } from "@/components/admin/BrandForm";

export const dynamic = "force-dynamic";

export default async function EditBrandPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  await connectToDatabase();
  const brand = await Brand.findOne({ publicId: publicId.toLowerCase() }).lean();

  if (!brand) {
    notFound();
  }

  return (
    <BrandForm
      mode="edit"
      baseUrl={getPublicBaseUrl()}
      initialValues={{
        publicId: brand.publicId,
        slug: brand.slug,
        slugLocked: Boolean(brand.slugLocked),
        name: brand.name,
        phone: brand.phone,
        whatsapp: brand.whatsapp,
        googleReviewUrl: brand.googleReviewUrl,
        logoUrl: brand.logoUrl,
        instagramUrl: brand.instagramUrl,
        email: brand.email,
        address: brand.address,
        locationUrl: brand.locationUrl,
        themeColor: brand.themeColor,
        standPlacement: brand.standPlacement,
        mode: brand.mode,
        status: brand.status,
      }}
    />
  );
}
