import mongoose, { Schema, type Model, type Document } from "mongoose";

export type BrandMode = "direct" | "profile";
export type BrandStatus = "active" | "paused";

export interface IBrand {
  publicId: string;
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
  mode: BrandMode;
  status: BrandStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface IBrandDocument extends IBrand, Document {}

const BrandSchema = new Schema<IBrandDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      index: true,
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
    },
    slugLocked: {
      type: Boolean,
      default: false,
    },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    whatsapp: { type: String, required: true, trim: true },
    googleReviewUrl: { type: String, required: true, trim: true },
    logoUrl: { type: String, trim: true },
    instagramUrl: { type: String, trim: true },
    email: { type: String, trim: true },
    address: { type: String, trim: true },
    locationUrl: { type: String, trim: true },
    themeColor: { type: String, trim: true },
    standPlacement: { type: String, trim: true },
    mode: {
      type: String,
      enum: ["direct", "profile"],
      default: "profile",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "paused"],
      default: "active",
      required: true,
    },
  },
  {
    collection: "brands",
    timestamps: true,
  }
);

if (
  mongoose.models.Brand &&
  (!mongoose.models.Brand.schema.path("locationUrl") ||
    !mongoose.models.Brand.schema.path("slugLocked"))
) {
  delete mongoose.models.Brand;
}

export const Brand: Model<IBrandDocument> =
  mongoose.models.Brand || mongoose.model<IBrandDocument>("Brand", BrandSchema);
