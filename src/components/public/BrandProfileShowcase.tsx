"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  MapPin,
  Phone,
  QrCode,
  RotateCw,
  Share2,
  Star,
  UserPlus,
  Wifi,
} from "lucide-react";
import { generateBrandedQrDataUrl } from "@/lib/qr";
import { BrandProfileActions } from "./BrandProfileActions";

interface BrandProfileShowcaseProps {
  publicId: string;
  routeKey: string;
  name: string;
  logoUrl?: string;
  address?: string;
  locationUrl?: string;
  source: string;
  themeColor: string;
  googleReviewUrl: string;
  phone: string;
  whatsapp: string;
  instagramUrl?: string;
}

function playCardFlipSound(toBack: boolean) {
  try {
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // 1. Soft filtered noise "paper/card whoosh"
    const duration = 0.14;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.setValueAtTime(1.8, now);
    filter.frequency.setValueAtTime(toBack ? 650 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(toBack ? 1800 : 520, now + duration);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.09, now + 0.03);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration);

    // 2. Subtle crisp "snap/tap" tone
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(toBack ? 240 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(toBack ? 420 : 190, now + 0.06);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.04, now + 0.01);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 250);
  } catch {
    // Never break card flip if Web Audio is unavailable/blocked
  }
}

function sendQuickTrack(publicId: string, type: "review_click" | "call_click", source: string) {
  try {
    const payload = JSON.stringify({ publicId, type, source });
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/track", blob)) return;
    }
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking
  }
}

export function BrandProfileShowcase({
  publicId,
  routeKey,
  name,
  logoUrl,
  address,
  locationUrl,
  source,
  themeColor,
  googleReviewUrl,
  phone,
  whatsapp,
  instagramUrl,
}: BrandProfileShowcaseProps) {
  const [flipped, setFlipped] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [shareUrl, setShareUrl] = useState<string>(`/b/${routeKey}`);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const origin = window.location.origin;
    const profileUrl = `${origin}/b/${routeKey}`;
    const qrTarget = `${origin}/r/${routeKey}?s=qr`;
    setShareUrl(profileUrl);

    let active = true;
    generateBrandedQrDataUrl(qrTarget, 384)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [routeKey]);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  async function handleShare() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: name,
          text: `Rate ${name} on Google or connect with us:`,
          url: shareUrl,
        });
        setShared(true);
        setTimeout(() => setShared(false), 1800);
        return;
      } catch {
        // user cancelled or unavailable — fall back to copy
      }
    }
    await handleCopyLink();
  }

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  const vcardHref = `/api/b/${publicId}/vcard?s=${encodeURIComponent(source)}`;
  const safeFile =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || routeKey;

  const quickTiles = (
    <div className="grid grid-cols-2 gap-2.5">
      <a
        href={googleReviewUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => sendQuickTrack(publicId, "review_click", source)}
        title="Rate us on Google"
        className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl border border-[#2a3242] bg-[#181d28]/80 text-xs font-medium text-slate-200 transition hover:-translate-y-0.5 hover:border-amber-400/50 hover:bg-[#1f2635] active:scale-[0.96]"
      >
        <Star className="h-4 w-4 fill-current" style={{ color: "#FBBC05" }} />
        <span>Review</span>
      </a>
      <a
        href={vcardHref}
        title="Save Contact"
        className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl border border-[#2a3242] bg-[#181d28]/80 text-xs font-medium text-slate-200 transition hover:-translate-y-0.5 hover:border-[#0044ff]/60 hover:bg-[#1f2635] active:scale-[0.96]"
      >
        <UserPlus className="h-4 w-4 text-[#60a5fa]" />
        <span>Save</span>
      </a>
      <a
        href={`tel:${phone}`}
        onClick={() => sendQuickTrack(publicId, "call_click", source)}
        title="Call"
        className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl border border-[#2a3242] bg-[#181d28]/80 text-xs font-medium text-slate-200 transition hover:-translate-y-0.5 hover:border-slate-400/50 hover:bg-[#1f2635] active:scale-[0.96]"
      >
        <Phone className="h-4 w-4 text-slate-200" />
        <span>Call</span>
      </a>
      <button
        type="button"
        onClick={handleShare}
        title="Share profile link"
        className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl border border-[#2a3242] bg-[#181d28]/80 text-xs font-medium text-slate-200 transition hover:-translate-y-0.5 hover:border-emerald-400/50 hover:bg-[#1f2635] active:scale-[0.96]"
      >
        {shared || copied ? (
          <>
            <Check className="h-4 w-4 text-emerald-400" />
            <span className="text-emerald-400">{copied ? "Copied" : "Shared"}</span>
          </>
        ) : (
          <>
            <Share2 className="h-4 w-4 text-emerald-400" />
            <span>Share</span>
          </>
        )}
      </button>
    </div>
  );

  return (
    <div className="relative z-10 flex w-full max-w-5xl items-center justify-center gap-10 lg:justify-between">
      {/* Left interactive card (desktop only) */}
      <aside className="mtd-side-float-left mtd-side-card hidden w-56 shrink-0 flex-col rounded-2xl p-4 lg:flex">
        <div className="mb-3 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          <span>Tap &amp; Connect</span>
          <Wifi className="h-3.5 w-3.5 rotate-90 text-[#60a5fa]" />
        </div>
        <div className="flex h-36 items-center justify-center rounded-xl border border-[#2a3242] bg-white p-1">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={`QR code for ${name}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <QrCode className="h-10 w-10 text-[#0044ff]" />
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#2a3242] bg-[#181d28] px-2 py-1.5 text-[11px] font-medium text-slate-200 transition hover:bg-[#1f2635] active:scale-[0.96]"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          {qrDataUrl ? (
            <a
              href={qrDataUrl}
              download={`${safeFile}-qr-${routeKey}.png`}
              className="keep-white inline-flex items-center justify-center gap-1 rounded-lg bg-[#0044ff] px-2 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#1a56ff] active:scale-[0.96]"
            >
              <Download className="h-3 w-3" />
              <span>QR</span>
            </a>
          ) : (
            <span className="inline-flex items-center justify-center rounded-lg bg-[#181d28] px-2 py-1.5 text-[11px] text-slate-500">
              QR
            </span>
          )}
        </div>
      </aside>

      {/* Center 3D Flip Card (Front = Profile, Back = QR & Instant Access) */}
      <div className="mtd-flip-scene w-full max-w-sm">
        <div className={`mtd-flip-inner ${flipped ? "is-flipped" : ""}`}>
          {/* FRONT FACE */}
          <div className="mtd-flip-face mtd-fade-up mtd-glass-card relative w-full overflow-hidden rounded-3xl">
            <div
              className="h-1.5 w-full"
              style={{ backgroundColor: themeColor }}
              aria-hidden="true"
            />

            {/* Flip trigger button */}
            <button
              type="button"
              onClick={() => {
                playCardFlipSound(true);
                setFlipped(true);
              }}
              aria-label="Tap to flip card"
              title="Tap to flip"
              className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#2a3242] bg-[#181d28]/85 px-3 py-1 text-[11px] font-medium text-slate-300 backdrop-blur transition hover:border-[#0044ff]/60 hover:text-white active:scale-[0.95]"
            >
              <span>Tap to flip</span>
              <RotateCw className="h-3 w-3 text-[#60a5fa]" />
            </button>

            <div className="p-7">
              <div className="mb-6 flex flex-col items-center text-center">
                <div style={{ animationDelay: "60ms" }} className="mtd-fade-up mb-4">
                  {logoUrl ? (
                    <div className="h-20 w-20 overflow-hidden rounded-2xl border border-[#2a3242] bg-white shadow-lg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={logoUrl}
                        alt={name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-[#2a3242] bg-[#181d28] text-2xl font-bold text-white shadow-lg">
                      {initials || "B"}
                    </div>
                  )}
                </div>

                <h1
                  style={{ animationDelay: "100ms" }}
                  className="mtd-fade-up text-2xl font-bold tracking-tight text-white"
                >
                  {name}
                </h1>

                <p
                  style={{ animationDelay: "155ms" }}
                  className="mtd-fade-up mt-2.5 text-sm text-slate-400"
                >
                  Tap below to leave us a review or connect with us.
                </p>
              </div>

              <BrandProfileActions
                publicId={publicId}
                source={source}
                themeColor={themeColor}
                googleReviewUrl={googleReviewUrl}
                phone={phone}
                whatsapp={whatsapp}
                instagramUrl={instagramUrl}
              />
            </div>

            <div className="mtd-glass-footer flex items-center justify-center gap-1.5 px-4 py-3">
              <span className="text-[11px] font-medium text-slate-400">Powered by</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dark.png?v=2"
                alt="MyTapDesk"
                className="logo-for-dark h-5 w-auto object-contain opacity-95"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-light.png?v=2"
                alt="MyTapDesk"
                className="logo-for-light h-5 w-auto object-contain opacity-95"
              />
            </div>
          </div>

          {/* BACK FACE (Mobile & Desktop 3D Flip — QR + Instant Access) */}
          <div className="mtd-flip-face mtd-flip-back mtd-glass-card flex flex-col overflow-hidden rounded-3xl">
            <div
              className="h-1.5 w-full"
              style={{ backgroundColor: themeColor }}
              aria-hidden="true"
            />

            <div className="flex flex-1 flex-col justify-between overflow-y-auto p-5">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Tap &amp; Connect
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playCardFlipSound(false);
                      setFlipped(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[#2a3242] bg-[#181d28] px-3 py-1 text-xs font-medium text-slate-200 transition hover:bg-[#1f2635] active:scale-[0.95]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                </div>

                {/* Location Card + Get Directions (shown when address or locationUrl is provided) */}
                {(address || locationUrl) && (
                  <div className="mb-3 rounded-2xl border border-[#2a3242] bg-[#181d28]/60 p-3.5">
                    <div className="flex items-start gap-3">
                      <div
                        className="keep-white flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: themeColor }}
                      >
                        <MapPin className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-white">Location</div>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                          {address || "Open location in Google Maps"}
                        </p>
                      </div>
                    </div>
                    {locationUrl && (
                      <a
                        href={locationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="keep-white mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white transition hover:opacity-95 active:scale-[0.97]"
                        style={{ backgroundColor: themeColor }}
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Get Directions</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Scannable QR Card */}
                <div className="flex flex-col items-center rounded-2xl border border-[#2a3242] bg-[#181d28]/50 p-3.5">
                  <div className="h-32 w-32 overflow-hidden rounded-xl bg-white p-0.5 shadow-md">
                    {qrDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={qrDataUrl}
                        alt={`QR code for ${name}`}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <QrCode className="h-10 w-10 text-[#0044ff]" />
                      </div>
                    )}
                  </div>
                  <p className="mt-2.5 text-center text-xs text-slate-400">
                    Scan to open {name}
                  </p>
                  <div className="mt-3 flex w-full gap-2">
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#2a3242] bg-[#131720] px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-[#1f2635] active:scale-[0.97]"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copied ? "Copied!" : "Copy Link"}</span>
                    </button>
                    {qrDataUrl && (
                      <a
                        href={qrDataUrl}
                        download={`${safeFile}-qr-${routeKey}.png`}
                        className="keep-white inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0044ff] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1a56ff] active:scale-[0.97]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Save QR</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Instant Access Quick Grid */}
                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    <span>Instant Access</span>
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  </div>
                  {quickTiles}
                </div>
              </div>
            </div>

            <div className="mtd-glass-footer flex items-center justify-center gap-1.5 px-4 py-3">
              <span className="text-[11px] font-medium text-slate-400">Powered by</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dark.png?v=2"
                alt="MyTapDesk"
                className="logo-for-dark h-5 w-auto object-contain opacity-95"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-light.png?v=2"
                alt="MyTapDesk"
                className="logo-for-light h-5 w-auto object-contain opacity-95"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Right interactive card (desktop only) */}
      <aside className="mtd-side-float-right mtd-side-card hidden w-56 shrink-0 flex-col rounded-2xl p-4 lg:flex">
        <div className="mb-3 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          <span>Instant Access</span>
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
        </div>
        {quickTiles}
        <button
          type="button"
          onClick={() => {
            const next = !flipped;
            playCardFlipSound(next);
            setFlipped(next);
          }}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2a3242] bg-[#181d28] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-[#1f2635] hover:text-white active:scale-[0.96]"
        >
          <RotateCw className="h-3 w-3" />
          <span>{flipped ? "Show Profile" : "Flip Card"}</span>
        </button>
      </aside>
    </div>
  );
}
