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
        style={{ backgroundColor: themeColor }}
        className="flex w-full items-center justify-center gap-2.5 rounded-2xl px-5 py-4 text-base font-semibold text-white shadow-sm transition active:scale-[0.98] hover:opacity-95"
      >
        <Star className="h-5 w-5 fill-current" />
        <span>Rate us on Google</span>
      </a>

      <div className="grid grid-cols-1 gap-2.5 pt-1">
        <a
          href={vcardHref}
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition active:scale-[0.98] hover:bg-slate-50"
        >
          <UserPlus className="h-4 w-4 text-slate-600" />
          <span>Save Contact</span>
        </a>

        <a
          href={`tel:${phone}`}
          onClick={() => sendTrackEvent(publicId, "call_click", source)}
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition active:scale-[0.98] hover:bg-slate-50"
        >
          <Phone className="h-4 w-4 text-slate-600" />
          <span>Call</span>
        </a>

        <a
          href={`https://wa.me/${whatsappDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => sendTrackEvent(publicId, "whatsapp_click", source)}
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-semibold text-emerald-800 transition active:scale-[0.98] hover:bg-emerald-100"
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
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-pink-200 bg-pink-50 px-5 py-3.5 text-sm font-semibold text-pink-800 transition active:scale-[0.98] hover:bg-pink-100"
          >
            <Instagram className="h-4 w-4" />
            <span>Instagram</span>
          </a>
        )}
      </div>
    </div>
  );
}
