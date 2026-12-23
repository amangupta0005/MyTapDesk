import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { UploadedLogo } from "@/models/UploadedLogo";

const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

const MAX_SIZE_BYTES = 1 * 1024 * 1024; // 1 MB

export async function POST(req: NextRequest) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only PNG, JPG, WEBP, or GIF images are allowed" },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Logo must be smaller than 1 MB" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    await connectToDatabase();
    const saved = await UploadedLogo.create({
      mimeType: file.type,
      data: buffer,
      size: file.size,
    });

    return NextResponse.json(
      { url: `/api/logos/${String(saved._id)}` },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/admin/upload-logo] error:", err);
    return NextResponse.json({ error: "Failed to upload logo" }, { status: 500 });
  }
}
