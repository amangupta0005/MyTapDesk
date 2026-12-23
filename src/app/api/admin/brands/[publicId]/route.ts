import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { brandUpdateSchema } from "@/lib/validation";
import { Brand } from "@/models/Brand";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ publicId: string }> }
) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  const { publicId } = await context.params;

  try {
    await connectToDatabase();
    const brand = await Brand.findOne({ publicId: publicId.toLowerCase() }).lean();
    if (!brand) {
      return NextResponse.json({ error: "Brand not found" }, { status: 404 });
    }
    return NextResponse.json({ brand: { ...brand, _id: String(brand._id) } });
  } catch (err) {
    console.error("[GET /api/admin/brands/[publicId]] error:", err);
    return NextResponse.json({ error: "Failed to load brand" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ publicId: string }> }
) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  const { publicId } = await context.params;

  try {
    const body = await req.json().catch(() => null);
    const parsed = brandUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const existing = await Brand.findOne({ publicId: publicId.toLowerCase() })
      .select("slug")
      .lean();
    if (!existing) {
      return NextResponse.json({ error: "Brand not found" }, { status: 404 });
    }

    // Explicitly strip immutable fields even if sent.
    const updateData = { ...parsed.data } as Record<string, unknown>;
    delete updateData.publicId;
    delete updateData._id;

    // Slug is write-once: once set, it can never be changed or cleared so printed NFC/QR stands never break.
    if (existing.slug) {
      if ("slug" in (body ?? {}) && parsed.data.slug !== existing.slug) {
        return NextResponse.json(
          {
            error: "Custom URL slug is permanent and cannot be changed once set.",
            fieldErrors: { slug: ["URL slug is locked permanently and cannot be changed."] },
          },
          { status: 400 }
        );
      }
      delete updateData.slug;
    }

    // Clear optional fields that were explicitly passed as empty strings (never slug).
    const unset: Record<string, 1> = {};
    for (const key of ["logoUrl", "instagramUrl", "email", "address", "themeColor", "standPlacement"]) {
      if (key in (body ?? {}) && parsed.data[key as keyof typeof parsed.data] === undefined) {
        delete updateData[key];
        unset[key] = 1;
      }
    }

    const updateQuery: Record<string, unknown> = {};
    if (Object.keys(updateData).length > 0) updateQuery.$set = updateData;
    if (Object.keys(unset).length > 0) updateQuery.$unset = unset;

    const updated = await Brand.findOneAndUpdate(
      { publicId: publicId.toLowerCase() },
      updateQuery,
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Brand not found" }, { status: 404 });
    }

    return NextResponse.json({ brand: { ...updated, _id: String(updated._id) } });
  } catch (err: unknown) {
    const mongoErr = err as { code?: number; keyPattern?: Record<string, number> };
    if (mongoErr?.code === 11000 && mongoErr.keyPattern?.slug) {
      return NextResponse.json(
        {
          error: "This custom URL name is already taken by another brand.",
          fieldErrors: { slug: ["This custom URL name is already in use."] },
        },
        { status: 409 }
      );
    }
    console.error("[PATCH /api/admin/brands/[publicId]] error:", err);
    return NextResponse.json({ error: "Failed to update brand" }, { status: 500 });
  }
}
// Intentionally NO DELETE handler: pause brands instead of deleting so publicId is never reused.
