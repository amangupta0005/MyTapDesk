"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, ExternalLink } from "lucide-react";
import { CopyButton } from "./CopyButton";

interface BrandShareCardProps {
  publicId: string;
  slug?: string;
  name: string;
  baseUrl?: string;
}

export function BrandShareCard({ publicId, slug, name, baseUrl }: BrandShareCardProps) {
  const [origin, setOrigin] = useState(baseUrl?.replace(/\/+$/, "") || "");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const currentOrigin = window.location.origin;
      const isDefaultLocalhost = !baseUrl || baseUrl.includes("localhost:3000");
      if (isDefaultLocalhost && currentOrigin !== baseUrl?.replace(/\/+$/, "")) {
        setOrigin(currentOrigin);
      } else if (!origin) {
        setOrigin(currentOrigin);
      }
    }
  }, [baseUrl, origin]);

  const effectiveBase = origin || "http://localhost:3000";
  const routeKey = slug || publicId;
  const brandUrl = `${effectiveBase}/b/${routeKey}`;
  const nfcUrl = `${effectiveBase}/r/${routeKey}?s=nfc`;
  const qrUrl = `${effectiveBase}/r/${routeKey}?s=qr`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrUrl, {
      width: 512,
      margin: 2,
      color: { dark: "#0b0d12", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => console.error("QR generation failed:", err));
    return () => {
      active = false;
    };
  }, [qrUrl]);

  const safeFile =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || routeKey;

  const links = [
    { label: "Brand Page URL", url: brandUrl, note: "Shared mobile profile page" },
    { label: "NFC Tag URL", url: nfcUrl, note: "Write this to the physical NFC stand" },
    { label: "QR Code URL", url: qrUrl, note: "Encoded in the downloadable QR below" },
  ];

  return (
    <div className="rounded-2xl border border-[#232a38] bg-[#131720] p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">Share Links &amp; QR Code</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Brand ID:{" "}
            <code className="rounded border border-[#2a3242] bg-[#0b0d12] px-1.5 py-0.5 font-mono text-slate-200">
              {publicId}
            </code>
            {slug && (
              <>
                {" · "}Slug:{" "}
                <code className="rounded border border-[#0044ff]/40 bg-[#0044ff]/15 px-1.5 py-0.5 font-mono text-[#60a5fa]">
                  {slug}
                </code>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_210px]">
        <div className="space-y-3">
          {links.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#232a38] bg-[#0b0d12] p-3.5"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-200">
                  {item.label}
                </span>
                <span className="text-[11px] text-slate-500">{item.note}</span>
              </div>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-lg border border-[#232a38] bg-[#131720] px-2.5 py-1.5 font-mono text-xs text-slate-200">
                  {item.url}
                </code>
                <CopyButton text={item.url} />
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#2a3242] bg-[#181d28] p-1.5 text-slate-300 transition hover:border-[#3b465c] hover:bg-[#1f2635] hover:text-white"
                  title={`Open ${item.label}`}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-[#232a38] bg-[#0b0d12] p-4 text-center">
          {qrDataUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt={`QR code for ${name}`}
                className="h-36 w-36 rounded-xl bg-white p-1.5 shadow-md"
              />
              <a
                href={qrDataUrl}
                download={`${safeFile}-qr-${routeKey}.png`}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0044ff] px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0044ff]/25 transition hover:bg-[#1a56ff]"
              >
                <Download className="h-3.5 w-3.5" />
                Download QR PNG
              </a>
            </>
          ) : (
            <div className="flex h-36 w-36 items-center justify-center rounded-xl bg-[#181d28] text-xs text-slate-400">
              Generating...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
