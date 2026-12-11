import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const BUCKET_NAME = "product-images";

function sanitizeFileName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  const folderRaw = String(formData.get("folder") ?? "products").trim();
  const folder = ["products", "banners", "catalog"].includes(folderRaw)
    ? folderRaw
    : "products";

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Image file is required." },
      { status: 400 }
    );
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, and WEBP images are supported." },
      { status: 400 }
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: "Image file size must be 5MB or less." },
      { status: 400 }
    );
  }

  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : "jpg";
  const safeBase = sanitizeFileName(file.name.replace(/\.[^.]+$/, "")) || "image";
  const storagePath = `${folder}/${Date.now()}-${Math.floor(Math.random() * 1000)}-${safeBase}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadErr } = await guard.admin.storage
    .from(BUCKET_NAME)
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { error: uploadErr.message || "Failed to upload image to Supabase Storage." },
      { status: 500 }
    );
  }

  const {
    data: { publicUrl },
  } = guard.admin.storage.from(BUCKET_NAME).getPublicUrl(storagePath);

  return NextResponse.json({ url: publicUrl, path: storagePath }, { status: 201 });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  let body: { url?: string; path?: string };
  try {
    body = (await request.json()) as { url?: string; path?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  let objectPath = (body.path ?? "").trim();
  if (!objectPath && body.url) {
    const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;
    const idx = body.url.indexOf(marker);
    if (idx >= 0) {
      objectPath = decodeURIComponent(body.url.slice(idx + marker.length));
    }
  }

  if (!objectPath) {
    // Local /images/ mock path or external URL — nothing to remove from Supabase bucket
    return NextResponse.json({ deleted: true, skippedLocal: true });
  }

  const { error } = await guard.admin.storage
    .from(BUCKET_NAME)
    .remove([objectPath]);

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to delete image from storage." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true, path: objectPath });
}
