import { BrandForm } from "@/components/admin/BrandForm";
import { getPublicBaseUrl } from "@/lib/env";

export default function NewBrandPage() {
  const baseUrl = getPublicBaseUrl();
  return <BrandForm mode="create" baseUrl={baseUrl} />;
}
