import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

export async function GET() {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.admin
    .from("hero_banners")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ banners: data ?? [] });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id =
    String(body.id ?? "").trim() ||
    `banner-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  const payload = {
    id,
    slot: body.slot ?? "hero_slide",
    title_en: String(body.title_en ?? "").trim(),
    title_bn: String(body.title_bn ?? "").trim(),
    subtitle_en: String(body.subtitle_en ?? "").trim(),
    subtitle_bn: String(body.subtitle_bn ?? "").trim(),
    badge_en: String(body.badge_en ?? "").trim(),
    badge_bn: String(body.badge_bn ?? "").trim(),
    price_label_en: String(body.price_label_en ?? "").trim(),
    price_label_bn: String(body.price_label_bn ?? "").trim(),
    cta_label_en: String(body.cta_label_en ?? "Shop Now").trim(),
    cta_label_bn: String(body.cta_label_bn ?? "এখনই কিনুন").trim(),
    cta_href: String(body.cta_href ?? "/shop").trim(),
    image_url: String(body.image_url ?? "").trim(),
    sort_order: Number(body.sort_order) || 1,
    is_active: body.is_active !== false,
  };

  if (!payload.title_en || !payload.image_url) {
    return NextResponse.json(
      { error: "Title and banner image are required." },
      { status: 400 }
    );
  }

  const { data, error } = await guard.admin
    .from("hero_banners")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Failed to save banner." },
      { status: 500 }
    );
  }

  revalidatePath("/");
  return NextResponse.json({ banner: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") ?? "").trim();

  if (!id) {
    return NextResponse.json({ error: "Banner id required." }, { status: 400 });
  }

  const { error } = await guard.admin
    .from("hero_banners")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/");
  return NextResponse.json({ deleted: true });
}
