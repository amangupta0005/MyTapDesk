"use client";

import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, CheckCircle2, Lock, LockOpen, Upload, X } from "lucide-react";
import { BrandShareCard } from "./BrandShareCard";

export interface BrandFormValues {
  publicId?: string;
  slug?: string;
  slugLocked?: boolean;
  name: string;
  phone: string;
  whatsapp: string;
  googleReviewUrl: string;
  logoUrl?: string;
  instagramUrl?: string;
  email?: string;
  address?: string;
  locationUrl?: string;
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

const inputCls =
  "w-full rounded-xl border border-[#2a3242] bg-[#0b0d12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#0044ff] focus:ring-2 focus:ring-[#0044ff]/25";

const THEME_SWATCHES = [
  { hex: "#0044ff", label: "Royal Blue (Default)" },
  { hex: "#0f172a", label: "Midnight" },
  { hex: "#16a34a", label: "Emerald" },
  { hex: "#0891b2", label: "Teal" },
  { hex: "#7c3aed", label: "Violet" },
  { hex: "#db2777", label: "Rose" },
  { hex: "#dc2626", label: "Crimson" },
  { hex: "#ea580c", label: "Orange" },
] as const;

export function BrandForm({ mode, initialValues, baseUrl }: BrandFormProps) {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [slug, setSlug] = useState(initialValues?.slug ?? "");
  const [slugLocked, setSlugLocked] = useState(Boolean(initialValues?.slugLocked));
  const [togglingLock, setTogglingLock] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(initialValues?.slug));
  const [phone, setPhone] = useState(initialValues?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(initialValues?.whatsapp ?? "");
  const [googleReviewUrl, setGoogleReviewUrl] = useState(initialValues?.googleReviewUrl ?? "");
  const [logoUrl, setLogoUrl] = useState(initialValues?.logoUrl ?? "");
  const [instagramUrl, setInstagramUrl] = useState(initialValues?.instagramUrl ?? "");
  const [email, setEmail] = useState(initialValues?.email ?? "");
  const [address, setAddress] = useState(initialValues?.address ?? "");
  const [locationUrl, setLocationUrl] = useState(initialValues?.locationUrl ?? "");
  const [themeColor, setThemeColor] = useState(initialValues?.themeColor ?? "#0044ff");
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
      ...(slugLocked ? {} : { slug }),
      slugLocked,
      phone,
      whatsapp,
      googleReviewUrl,
      logoUrl,
      instagramUrl,
      email,
      address,
      locationUrl,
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
      setSlugLocked(Boolean(brand.slugLocked));
      setPhone(brand.phone);
      setWhatsapp(brand.whatsapp);
      setJustSaved(true);
    } catch {
      setFormError("Network error while saving brand.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleSlugLock() {
    if (!savedBrand?.publicId) {
      // On unsaved create form, just toggle local state before saving.
      setSlugLocked((prev) => !prev);
      return;
    }

    const nextLocked = !slugLocked;
    if (!nextLocked) {
      const ok = window.confirm(
        "This slug is marked as locked for printing. If QR codes or NFC tags were already printed/written with this slug, changing it will break them. Unlock anyway?"
      );
      if (!ok) return;
    } else if (!slug.trim()) {
      setFieldErrors((prev) => ({
        ...prev,
        slug: ["Enter a slug before locking it for printing."],
      }));
      return;
    }

    setTogglingLock(true);
    setFormError(null);
    setFieldErrors({});
    try {
      const res = await fetch(`/api/admin/brands/${savedBrand.publicId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          nextLocked ? { slug, slugLocked: true } : { slugLocked: false }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || "Failed to update slug lock");
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        return;
      }
      const brand = data.brand;
      setSlug(brand.slug ?? "");
      setSlugLocked(Boolean(brand.slugLocked));
      setSavedBrand({ publicId: brand.publicId, slug: brand.slug, name: brand.name });
    } catch {
      setFormError("Network error while updating slug lock.");
    } finally {
      setTogglingLock(false);
    }
  }

  function renderFieldError(field: string) {
    const msgs = fieldErrors[field];
    if (!msgs || msgs.length === 0) return null;
    return <p className="mt-1 text-xs text-red-400">{msgs[0]}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to brands
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {mode === "create" ? "Add New Brand" : `Edit ${initialValues?.name ?? "Brand"}`}
            </h1>
            {mode === "edit" && (
              <span
                className={
                  status === "active"
                    ? "inline-flex rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30"
                    : "inline-flex rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-400 ring-1 ring-amber-500/30"
                }
              >
                {status}
              </span>
            )}
          </div>
        </div>

        {savedBrand && (
          <Link
            href={`/admin/brands/${savedBrand.publicId}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2a3242] bg-[#131720] px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-[#3b465c] hover:bg-[#181d28] hover:text-white"
          >
            <BarChart3 className="h-4 w-4 text-[#60a5fa]" />
            View Analytics
          </Link>
        )}
      </div>

      {justSaved && savedBrand && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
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
        className="space-y-6 rounded-2xl border border-[#232a38] bg-[#131720] p-6"
      >
        {formError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {formError}
          </div>
        )}

        <section className="space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Required Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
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
                className={inputCls}
              />
              {renderFieldError("name")}
            </div>

            <div className="sm:col-span-2">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
                  <span>Custom URL Name / Slug</span>
                  {slugLocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-400 ring-1 ring-amber-500/30">
                      <Lock className="h-3 w-3" />
                      Locked for printing
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
                      <LockOpen className="h-3 w-3" />
                      Unlocked (editable)
                    </span>
                  )}
                </label>

                <button
                  type="button"
                  disabled={togglingLock}
                  onClick={handleToggleSlugLock}
                  className={
                    slugLocked
                      ? "inline-flex items-center gap-1.5 rounded-lg border border-[#2a3242] bg-[#181d28] px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:bg-[#1f2635] hover:text-white disabled:opacity-50"
                      : "inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-400 transition hover:bg-amber-500/20 disabled:opacity-50"
                  }
                >
                  {slugLocked ? (
                    <>
                      <LockOpen className="h-3.5 w-3.5" />
                      {togglingLock ? "Unlocking..." : "Unlock Slug"}
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      {togglingLock ? "Locking..." : "Lock Slug for Printing"}
                    </>
                  )}
                </button>
              </div>
              <div
                className={`flex items-center overflow-hidden rounded-xl border border-[#2a3242] ${
                  slugLocked
                    ? "bg-[#0f131b] text-slate-500"
                    : "bg-[#0b0d12] focus-within:border-[#0044ff] focus-within:ring-2 focus-within:ring-[#0044ff]/25"
                }`}
              >
                <span className="border-r border-[#232a38] bg-[#181d28] px-3 py-2.5 text-xs font-mono text-slate-400 whitespace-nowrap">
                  /b/ &amp; /r/
                </span>
                <input
                  type="text"
                  value={slug}
                  disabled={slugLocked}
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
                  className="w-full bg-transparent px-3 py-2.5 font-mono text-sm text-white placeholder-slate-500 outline-none disabled:cursor-not-allowed disabled:text-slate-500"
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {slugLocked ? (
                  <>
                    Marked as sent for printing. Editing is disabled so QR codes and NFC stands
                    pointing to <code className="text-slate-300">{slug || savedBrand?.publicId}</code>{" "}
                    stay safe.
                  </>
                ) : (
                  <>
                    Used for Brand Page (<code>/b/{slug || savedBrand?.publicId || "your-brand-name"}</code>),
                    NFC (<code>/r/{slug || savedBrand?.publicId || "your-brand-name"}?s=nfc</code>),
                    and QR (<code>/r/{slug || savedBrand?.publicId || "your-brand-name"}?s=qr</code>).{" "}
                    Click <strong className="text-slate-300">Lock Slug for Printing</strong> when this
                    brand is ready to print.
                  </>
                )}
              </p>
              {renderFieldError("slug")}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Phone Number (India) *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210 or +919876543210"
                className={inputCls}
              />
              {renderFieldError("phone")}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                WhatsApp Number (India) *
              </label>
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="9876543210 or +919876543210"
                className={inputCls}
              />
              {renderFieldError("whatsapp")}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Google Review Link (https:// Google domain) *
              </label>
              <input
                type="url"
                required
                value={googleReviewUrl}
                onChange={(e) => setGoogleReviewUrl(e.target.value)}
                placeholder="https://g.page/r/your-place-id/review"
                className={inputCls}
              />
              {renderFieldError("googleReviewUrl")}
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t border-[#232a38] pt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Optional Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Brand Logo (Upload file or paste https:// URL)
              </label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                {logoUrl && (
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#2a3242] bg-[#0b0d12]">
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
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-white hover:bg-black"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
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
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a3242] bg-[#181d28] px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-[#3b465c] hover:bg-[#1f2635] hover:text-white disabled:opacity-60"
                    >
                      <Upload className="h-4 w-4 text-[#60a5fa]" />
                      {uploadingLogo ? "Uploading..." : "Upload Logo"}
                    </button>
                    <span className="text-xs text-slate-500">
                      PNG, JPG, WEBP or GIF · Max 1 MB
                    </span>
                  </div>

                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="Or paste https://example.com/logo.png"
                    className={inputCls}
                  />
                  {logoError && <p className="text-xs text-red-400">{logoError}</p>}
                  {renderFieldError("logoUrl")}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Instagram Link (https://)
              </label>
              <input
                type="url"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://instagram.com/yourbrand"
                className={inputCls}
              />
              {renderFieldError("instagramUrl")}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hello@yourbrand.com"
                className={inputCls}
              />
              {renderFieldError("email")}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Stand Placement
              </label>
              <input
                type="text"
                value={standPlacement}
                onChange={(e) => setStandPlacement(e.target.value)}
                placeholder="e.g. Reception Desk / Billing Counter"
                className={inputCls}
              />
              {renderFieldError("standPlacement")}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Theme Colour
              </label>
              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                {THEME_SWATCHES.map((swatch) => {
                  const selected = themeColor.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setThemeColor(swatch.hex)}
                      title={swatch.label}
                      aria-label={swatch.label}
                      className={`h-7 w-7 rounded-full border border-white/20 transition hover:scale-110 ${
                        selected ? "ring-2 ring-white ring-offset-2 ring-offset-[#131720]" : ""
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(themeColor) ? themeColor : "#0044ff"}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded-xl border border-[#2a3242] bg-[#0b0d12] p-0.5"
                />
                <input
                  type="text"
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  placeholder="#0044ff"
                  className={`${inputCls} font-mono`}
                />
              </div>
              {renderFieldError("themeColor")}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop 4, MG Road, Bengaluru"
                className={inputCls}
              />
              {renderFieldError("address")}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Location URL / Google Maps Link (https://)
              </label>
              <input
                type="url"
                value={locationUrl}
                onChange={(e) => setLocationUrl(e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className={inputCls}
              />
              <p className="mt-1 text-xs text-slate-500">
                Shown on the back of the profile card with a &ldquo;Get Directions&rdquo; button.
              </p>
              {renderFieldError("locationUrl")}
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t border-[#232a38] pt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Settings
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Redirect Mode
              </label>
              <select
                value={redirectMode}
                onChange={(e) => setRedirectMode(e.target.value as "direct" | "profile")}
                className={inputCls}
              >
                <option value="profile">Profile page (/b/[id] with review + actions)</option>
                <option value="direct">Direct (straight to Google Review link)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "paused")}
                className={inputCls}
              >
                <option value="active">Active</option>
                <option value="paused">Paused (shows unavailable page)</option>
              </select>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3 border-t border-[#232a38] pt-5">
          <Link
            href="/admin"
            className="rounded-xl border border-[#2a3242] bg-[#181d28] px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-[#1f2635] hover:text-white"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#0044ff] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#0044ff]/25 transition hover:bg-[#1a56ff] disabled:opacity-60"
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
