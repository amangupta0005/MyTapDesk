"use client";

import { useEffect, useRef } from "react";
import { UserPlus } from "lucide-react";

type ClientTrackEvent =
  | "page_view"
  | "review_click"
  | "save_contact"
  | "call_click"
  | "whatsapp_click"
  | "instagram_click";

interface BrandProfileActionsProps {
  publicId: string;
  source: string;
  themeColor: string;
  googleReviewUrl: string;
  phone: string;
  whatsapp: string;
  instagramUrl?: string;
}

function sendTrackEvent(publicId: string, type: ClientTrackEvent, source: string) {
  try {
    const payload = JSON.stringify({ publicId, type, source });
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/track", blob)) {
        return;
      }
    }
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never block user actions on tracking errors.
  }
}

function GoogleGIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        fill="#25D366"
        d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm0 18.14c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.24 8.24 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.23 8.24Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.57.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.16-.48-.29Z"
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="mtd-ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#feda75" />
          <stop offset="25%" stopColor="#fa7e1e" />
          <stop offset="50%" stopColor="#d62976" />
          <stop offset="75%" stopColor="#962fbf" />
          <stop offset="100%" stopColor="#4f5bd5" />
        </linearGradient>
      </defs>
      <rect
        x="2.5"
        y="2.5"
        width="19"
        height="19"
        rx="5.5"
        fill="none"
        stroke="url(#mtd-ig-grad)"
        strokeWidth="2.2"
      />
      <circle
        cx="12"
        cy="12"
        r="4.2"
        fill="none"
        stroke="url(#mtd-ig-grad)"
        strokeWidth="2.2"
      />
      <circle cx="17.3" cy="6.7" r="1.3" fill="url(#mtd-ig-grad)" />
    </svg>
  );
}

function CallSignalIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2Z"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        d="M14 3.5a6.5 6.5 0 0 1 6.5 6.5M14 7a3 3 0 0 1 3 3"
      />
    </svg>
  );
}

export function BrandProfileActions({
  publicId,
  source,
  themeColor,
  googleReviewUrl,
  phone,
  whatsapp,
  instagramUrl,
}: BrandProfileActionsProps) {
  const viewSent = useRef(false);

  useEffect(() => {
    if (viewSent.current) return;
    viewSent.current = true;
    sendTrackEvent(publicId, "page_view", source);
  }, [publicId, source]);

  const whatsappDigits = whatsapp.replace(/\D/g, "");
  const vcardHref = `/api/b/${publicId}/vcard?s=${encodeURIComponent(source)}`;

  return (
    <div className="space-y-3">
      {/* Primary CTA: Always visible to everyone (no review gating) — text: Rate us on Google + Google G logo only */}
      <a
        href={googleReviewUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => sendTrackEvent(publicId, "review_click", source)}
        style={{ animationDelay: "180ms" }}
        className="mtd-fade-up mtd-shimmer-wrap flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
      >
        <GoogleGIcon />
        <span>Rate us on Google</span>
      </a>

      {/* Solid Accent CTA: Save Contact (uses brand theme colour with guaranteed white text) */}
      <a
        href={vcardHref}
        style={{ backgroundColor: themeColor, animationDelay: "240ms" }}
        className="mtd-fade-up keep-white flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:opacity-95 hover:shadow-md active:scale-[0.97]"
      >
        <UserPlus className="h-4 w-4" />
        <span>Save Contact</span>
      </a>

      <div className="grid grid-cols-1 gap-2.5">
        <a
          href={`tel:${phone}`}
          onClick={() => sendTrackEvent(publicId, "call_click", source)}
          style={{ animationDelay: "300ms" }}
          className="mtd-fade-up flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[#2a3242] bg-[#181d28]/90 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1f2635] hover:shadow-sm active:scale-[0.97]"
        >
          <CallSignalIcon />
          <span>Call</span>
        </a>

        <a
          href={`https://wa.me/${whatsappDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => sendTrackEvent(publicId, "whatsapp_click", source)}
          style={{ animationDelay: "360ms" }}
          className="mtd-fade-up flex w-full items-center justify-center gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-5 py-3 text-sm font-semibold text-emerald-400 backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500/20 hover:shadow-sm active:scale-[0.97]"
        >
          <WhatsAppIcon />
          <span>WhatsApp</span>
        </a>

        {instagramUrl && (
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => sendTrackEvent(publicId, "instagram_click", source)}
            style={{ animationDelay: "420ms" }}
            className="mtd-fade-up flex w-full items-center justify-center gap-2.5 rounded-2xl border border-pink-500/35 bg-pink-500/12 px-5 py-3 text-sm font-semibold text-pink-400 backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:bg-pink-500/20 hover:shadow-sm active:scale-[0.97]"
          >
            <InstagramIcon />
            <span>Instagram</span>
          </a>
        )}
      </div>
    </div>
  );
}
