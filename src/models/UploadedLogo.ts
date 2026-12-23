import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IUploadedLogo extends Document {
  mimeType: string;
  data: Buffer;
  size: number;
  createdAt: Date;
}

const UploadedLogoSchema = new Schema<IUploadedLogo>(
  {
    mimeType: { type: String, required: true },
    data: { type: Buffer, required: true },
    size: { type: Number, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  {
    collection: "uploaded_logos",
    versionKey: false,
  }
);

export const UploadedLogo: Model<IUploadedLogo> =
  mongoose.models.UploadedLogo ||
  mongoose.model<IUploadedLogo>("UploadedLogo", UploadedLogoSchema);
