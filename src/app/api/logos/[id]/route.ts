import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { UploadedLogo } from "@/models/UploadedLogo";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid logo ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const logo = await UploadedLogo.findById(id);
    if (!logo) {
      return NextResponse.json({ error: "Logo not found" }, { status: 404 });
    }

    let rawBytes: Buffer;
    if (Buffer.isBuffer(logo.data)) {
      rawBytes = logo.data;
    } else if (
      logo.data &&
      typeof logo.data === "object" &&
      "buffer" in (logo.data as unknown as Record<string, unknown>)
    ) {
      const bin = logo.data as unknown as { buffer: Uint8Array; position?: number };
      rawBytes = Buffer.from(bin.buffer.subarray(0, bin.position ?? bin.buffer.byteLength));
    } else {
      rawBytes = Buffer.from(logo.data as unknown as Uint8Array);
    }

    return new NextResponse(new Uint8Array(rawBytes), {
      status: 200,
      headers: {
        "Content-Type": logo.mimeType,
        "Content-Length": String(rawBytes.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("[GET /api/logos/[id]] error:", err);
    return NextResponse.json({ error: "Failed to load logo" }, { status: 500 });
  }
}
