"use client";

import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, CheckCircle2, Upload, X } from "lucide-react";
import { BrandShareCard } from "./BrandShareCard";

export interface BrandFormValues {
  publicId?: string;
  slug?: string;
  name: string;
  phone: string;
  whatsapp: string;
  googleReviewUrl: string;
  logoUrl?: string;
  instagramUrl?: string;
  email?: string;
  address?: string;
  themeColor?: string;
  standPlacement?: string;
  mode: "direct" | "profile";
  status: "active" | "paused";
}

interface BrandFormProps {
  mode: "create" | "edit";
  initialValues?: BrandFormValues;
  baseUrl?: string;
}

export function BrandForm({ mode, initialValues, baseUrl }: BrandFormProps) {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [slug, setSlug] = useState(initialValues?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialValues?.slug));
  const [phone, setPhone] = useState(initialValues?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(initialValues?.whatsapp ?? "");
  const [googleReviewUrl, setGoogleReviewUrl] = useState(initialValues?.googleReviewUrl ?? "");
  const [logoUrl, setLogoUrl] = useState(initialValues?.logoUrl ?? "");
  const [instagramUrl, setInstagramUrl] = useState(initialValues?.instagramUrl ?? "");
  const [email, setEmail] = useState(initialValues?.email ?? "");
  const [address, setAddress] = useState(initialValues?.address ?? "");
  const [themeColor, setThemeColor] = useState(initialValues?.themeColor ?? "#1a73e8");
  const [standPlacement, setStandPlacement] = useState(initialValues?.standPlacement ?? "");
  const [redirectMode, setRedirectMode] = useState<"direct" | "profile">(
    initialValues?.mode ?? "profile"
  );
  const [status, setStatus] = useState<"active" | "paused">(
    initialValues?.status ?? "active"
  );

  const [submitting, setSubmitting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [savedBrand, setSavedBrand] = useState<{ publicId: string; slug?: string; name: string } | null>(
    mode === "edit" && initialValues?.publicId
      ? { publicId: initialValues.publicId, slug: initialValues.slug, name: initialValues.name }
      : null
  );
  const [justSaved, setJustSaved] = useState(false);

  async function handleLogoFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);

    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      setLogoError("Please choose a PNG, JPG, WEBP, or GIF image.");
      e.target.value = "";
      return;
    }

    if (file.size > 1 * 1024 * 1024) {
      setLogoError("Logo file must be smaller than 1 MB.");
      e.target.value = "";
      return;
    }

    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload-logo", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        setLogoError(data.error || "Upload failed. Please try again.");
        return;
      }
      setLogoUrl(data.url);
    } catch {
      setLogoError("Network error while uploading logo.");
    } finally {
      setUploadingLogo(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});
    setJustSaved(false);

    const payload = {
      name,
      slug,
      phone,
      whatsapp,
      googleReviewUrl,
      logoUrl,
      instagramUrl,
      email,
      address,
      themeColor,
      standPlacement,
      mode: redirectMode,
      status,
    };

    try {
      const endpoint =
        mode === "create"
          ? "/api/admin/brands"
          : `/api/admin/brands/${initialValues?.publicId}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setFormError(data.error || "Failed to save brand");
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        return;
      }

      const brand = data.brand;
      setSavedBrand({ publicId: brand.publicId, slug: brand.slug, name: brand.name });
      setSlug(brand.slug ?? "");
      setPhone(brand.phone);
      setWhatsapp(brand.whatsapp);
      setJustSaved(true);
    } catch {
      setFormError("Network error while saving brand.");
    } finally {
      setSubmitting(false);
    }
  }

  function renderFieldError(field: string) {
    const msgs = fieldErrors[field];
    if (!msgs || msgs.length === 0) return null;
    return <p className="mt-1 text-xs text-red-600">{msgs[0]}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to brands
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            {mode === "create" ? "Add New Brand" : `Edit ${initialValues?.name ?? "Brand"}`}
          </h1>
        </div>

        {savedBrand && (
          <Link
            href={`/admin/brands/${savedBrand.publicId}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <BarChart3 className="h-4 w-4" />
            View Analytics
          </Link>
        )}
      </div>

      {justSaved && savedBrand && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Brand saved successfully! Use the links and downloadable QR code below.
          </span>
        </div>
      )}

      {savedBrand && (
        <BrandShareCard
          publicId={savedBrand.publicId}
          slug={savedBrand.slug}
          name={savedBrand.name}
          baseUrl={baseUrl}
        />
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6"
      >
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {formError}
          </div>
        )}

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Required Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Brand Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setName(nextName);
                  if (mode === "create" && !slugTouched && !savedBrand?.slug) {
                    setSlug(
                      nextName
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/-+/g, "-")
                        .replace(/^-+|-+$/g, "")
                    );
                  }
                }}
                placeholder="e.g. Chai & Co. Cafe"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />
              {renderFieldError("name")}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Custom URL Name / Slug {savedBrand?.slug ? "(locked permanently)" : "(optional, set once)"}
              </label>
              <div
                className={`flex items-center overflow-hidden rounded-lg border border-slate-300 ${
                  savedBrand?.slug
                    ? "bg-slate-100 text-slate-500"
                    : "bg-white focus-within:border-slate-900 focus-within:ring-2 focus-within:ring-slate-900/10"
                }`}
              >
                <span className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 whitespace-nowrap">
                  /b/ &amp; /r/
                </span>
                <input
                  type="text"
                  value={slug}
                  disabled={Boolean(savedBrand?.slug)}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]+/g, "-")
                        .replace(/-+/g, "-")
                    );
                  }}
                  placeholder="your-brand-name"
                  className="w-full px-3 py-2 text-sm font-mono outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
                />
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {savedBrand?.slug ? (
                  <>
                    Locked permanently to <code>{savedBrand.slug}</code> so your Brand Page, NFC
                    tags, and printed QR codes never break.
                  </>
                ) : (
                  <>
                    Used for Brand Page (<code>/b/{slug || savedBrand?.publicId || "your-brand-name"}</code>),
                    NFC (<code>/r/{slug || savedBrand?.publicId || "your-brand-name"}?s=nfc</code>),
                    and QR (<code>/r/{slug || savedBrand?.publicId || "your-brand-name"}?s=qr</code>).
                    <strong> Once saved, it cannot be changed.</strong>
                  </>
                )}
              </p>
              {renderFieldError("slug")}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Phone Number (India) *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210 or +919876543210"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />
              {renderFieldError("phone")}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                WhatsApp Number (India) *
              </label>
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="9876543210 or +919876543210"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />
              {renderFieldError("whatsapp")}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Google Review Link (https:// Google domain) *
              </label>
              <input
                type="url"
                required
                value={googleReviewUrl}
                onChange={(e) => setGoogleReviewUrl(e.target.value)}
                placeholder="https://g.page/r/your-place-id/review"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />
              {renderFieldError("googleReviewUrl")}
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t border-slate-100 pt-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Optional Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Brand Logo (Upload file or paste https:// URL)
              </label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                {logoUrl && (
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logoUrl}
                      alt="Logo preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setLogoUrl("")}
                      title="Remove logo"
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-slate-900"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingLogo}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                    >
                      <Upload className="h-4 w-4" />
                      {uploadingLogo ? "Uploading..." : "Upload Logo"}
                    </button>
                    <span className="text-xs text-slate-400">
                      PNG, JPG, WEBP or GIF · Max 1 MB
                    </span>
                  </div>

                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="Or paste https://example.com/logo.png"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                  />
                  {logoError && <p className="text-xs text-red-600">{logoError}</p>}
                  {renderFieldError("logoUrl")}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Instagram Link (https://)
              </label>
              <input
                type="url"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://instagram.com/yourbrand"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />
              {renderFieldError("instagramUrl")}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hello@yourbrand.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />
              {renderFieldError("email")}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Stand Placement
              </label>
              <input
                type="text"
                value={standPlacement}
                onChange={(e) => setStandPlacement(e.target.value)}
                placeholder="e.g. Reception Desk / Billing Counter"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />
              {renderFieldError("standPlacement")}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop 4, MG Road, Bengaluru"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />
              {renderFieldError("address")}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Theme Colour
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(themeColor) ? themeColor : "#1a73e8"}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5"
                />
                <input
                  type="text"
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  placeholder="#1a73e8"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
              {renderFieldError("themeColor")}
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t border-slate-100 pt-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Settings
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Redirect Mode
              </label>
              <select
                value={redirectMode}
                onChange={(e) => setRedirectMode(e.target.value as "direct" | "profile")}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="profile">Profile page (/b/[id] with review + actions)</option>
                <option value="direct">Direct (straight to Google Review link)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "paused")}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="active">Active</option>
                <option value="paused">Paused (shows unavailable page)</option>
              </select>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
          <Link
            href="/admin"
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : mode === "create"
              ? "Create Brand"
              : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
