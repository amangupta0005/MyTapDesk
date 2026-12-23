import type { Types } from "mongoose";
import { connectToDatabase } from "./mongodb";
import { Event, type DeviceType, type EventSource, type EventType } from "@/models/Event";

export const VISITOR_COOKIE_NAME = "gr_vid";
export const TAP_DEDUP_WINDOW_MS = 30 * 1000;

const BOT_UA_REGEX =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|whatsapp|telegrambot|twitterbot|linkedinbot|slackbot|discordbot|pinterest|applebot|preview|curl|wget|python-requests|go-http-client|headlesschrome|lighthouse|uptimerobot|pingdom/i;

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || !userAgent.trim()) return false;
  return BOT_UA_REGEX.test(userAgent);
}

export function detectDeviceType(userAgent: string | null | undefined): DeviceType {
  if (!userAgent) return "unknown";
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) {
    return "tablet";
  }
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) {
    return "mobile";
  }
  if (/windows|macintosh|linux|cros/i.test(ua)) {
    return "desktop";
  }
  return "unknown";
}

export function normalizeSource(raw: string | null | undefined): EventSource {
  const value = raw?.trim().toLowerCase();
  if (value === "nfc") return "nfc";
  if (value === "qr") return "qr";
  if (value === "direct") return "direct";
  return "unknown";
}

export interface RecordEventParams {
  brandId: Types.ObjectId | string;
  type: EventType;
  source?: EventSource;
  userAgent?: string | null;
  visitorId?: string;
}

/**
 * Safely records an analytics event.
 * - Ignores known bots and link-preview crawlers.
 * - Deduplicates repeat "tap" events from the same visitorId within 30 seconds.
 * - Never throws: tracking failures must not block redirects or user actions.
 */
export async function recordEventSafe(params: RecordEventParams): Promise<boolean> {
  try {
    if (isBotUserAgent(params.userAgent)) {
      return false;
    }

    await connectToDatabase();

    if (params.type === "tap" && params.visitorId) {
      const cutoff = new Date(Date.now() - TAP_DEDUP_WINDOW_MS);
      const recentTap = await Event.exists({
        brandId: params.brandId,
        type: "tap",
        visitorId: params.visitorId,
        createdAt: { $gte: cutoff },
      });
      if (recentTap) {
        return false;
      }
    }

    await Event.create({
      brandId: params.brandId,
      type: params.type,
      source: params.source ?? "unknown",
      deviceType: detectDeviceType(params.userAgent),
      visitorId: params.visitorId,
      createdAt: new Date(),
    });

    return true;
  } catch (error) {
    console.error("[tracking] failed to record event:", error);
    return false;
  }
}
