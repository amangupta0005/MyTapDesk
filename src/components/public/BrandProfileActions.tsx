"use client";

import { useEffect, useRef } from "react";
import {
  Instagram,
  MessageCircle,
  Phone,
  Star,
  UserPlus,
} from "lucide-react";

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
      {/* Primary CTA: Always visible to everyone (no review gating) */}
      <a
        href={googleReviewUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => sendTrackEvent(publicId, "review_click", source)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold text-slate-900 shadow-xs transition active:scale-[0.98] hover:border-slate-300 hover:bg-slate-50"
      >
        <span className="flex items-center gap-2.5">
          <GoogleGIcon />
          <span>Review on Google</span>
        </span>
        <span className="flex items-center gap-0.5 text-amber-400" aria-label="5 stars">
          {[...Array(5)].map((_, idx) => (
            <Star key={idx} className="h-3.5 w-3.5 fill-current" />
          ))}
        </span>
      </a>

      {/* Solid Accent CTA: Save Contact */}
      <a
        href={vcardHref}
        style={{ backgroundColor: themeColor }}
        className="flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] hover:opacity-95"
      >
        <UserPlus className="h-4 w-4" />
        <span>Save Contact</span>
      </a>

      <div className="grid grid-cols-1 gap-2.5">
        <a
          href={`tel:${phone}`}
          onClick={() => sendTrackEvent(publicId, "call_click", source)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-800 transition active:scale-[0.98] hover:bg-slate-100"
        >
          <Phone className="h-4 w-4 text-slate-600" />
          <span>Call</span>
        </a>

        <a
          href={`https://wa.me/${whatsappDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => sendTrackEvent(publicId, "whatsapp_click", source)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-700 transition active:scale-[0.98] hover:bg-emerald-100"
        >
          <MessageCircle className="h-4 w-4" />
          <span>WhatsApp</span>
        </a>

        {instagramUrl && (
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => sendTrackEvent(publicId, "instagram_click", source)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-pink-200 bg-pink-50 px-5 py-3 text-sm font-semibold text-pink-700 transition active:scale-[0.98] hover:bg-pink-100"
          >
            <Instagram className="h-4 w-4" />
            <span>Instagram</span>
          </a>
        )}
      </div>
    </div>
  );
}
