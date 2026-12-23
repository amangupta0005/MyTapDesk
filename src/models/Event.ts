import mongoose, { Schema, type Model, type Document, type Types } from "mongoose";

export const EVENT_TYPES = [
  "tap",
  "page_view",
  "review_click",
  "save_contact",
  "call_click",
  "whatsapp_click",
  "instagram_click",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_SOURCES = ["nfc", "qr", "direct", "unknown"] as const;
export type EventSource = (typeof EVENT_SOURCES)[number];

export const DEVICE_TYPES = ["mobile", "tablet", "desktop", "unknown"] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];

export interface IEvent {
  brandId: Types.ObjectId;
  type: EventType;
  source: EventSource;
  deviceType: DeviceType;
  visitorId?: string;
  createdAt: Date;
}

export interface IEventDocument extends IEvent, Document {}

const EventSchema = new Schema<IEventDocument>(
  {
    brandId: {
      type: Schema.Types.ObjectId,
      ref: "Brand",
      required: true,
    },
    type: {
      type: String,
      enum: EVENT_TYPES,
      required: true,
    },
    source: {
      type: String,
      enum: EVENT_SOURCES,
      default: "unknown",
      required: true,
    },
    deviceType: {
      type: String,
      enum: DEVICE_TYPES,
      default: "unknown",
      required: true,
    },
    visitorId: {
      type: String,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    collection: "events",
    versionKey: false,
  }
);

EventSchema.index({ brandId: 1, createdAt: -1 });
EventSchema.index({ brandId: 1, visitorId: 1, type: 1, createdAt: -1 }, { sparse: true });

export const Event: Model<IEventDocument> =
  mongoose.models.Event || mongoose.model<IEventDocument>("Event", EventSchema);
