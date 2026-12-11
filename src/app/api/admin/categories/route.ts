import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.admin
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ categories: data ?? [] });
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

  const nameEn = String(body.name_en ?? "").trim();
  const slug = slugify(String(body.slug ?? nameEn));
  if (!nameEn || !slug) {
    return NextResponse.json(
      { error: "Category name and slug are required." },
      { status: 400 }
    );
  }

  const payload = {
    slug,
    name_en: nameEn,
    name_bn: String(body.name_bn ?? "").trim() || nameEn,
    subtitle_en: String(body.subtitle_en ?? "").trim(),
    subtitle_bn: String(body.subtitle_bn ?? "").trim(),
    icon_name: String(body.icon_name ?? "Smartphone").trim(),
    image_url: String(body.image_url ?? "").trim(),
    sort_order: Number(body.sort_order) || 1,
    is_active: body.is_active !== false,
  };

  let res;
  if (body.id) {
    res = await guard.admin
      .from("categories")
      .update(payload)
      .eq("id", String(body.id))
      .select("*")
      .single();
  } else {
    res = await guard.admin
      .from("categories")
      .upsert(payload, { onConflict: "slug" })
      .select("*")
      .single();
  }

  if (res.error || !res.data) {
    return NextResponse.json(
      { error: res.error?.message || "Failed to save category." },
      { status: 500 }
    );
  }

  revalidatePath("/", "layout");
  revalidatePath("/shop");
  revalidatePath("/category/[slug]", "page");
  return NextResponse.json({ category: res.data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") ?? "").trim();
  if (!id) {
    return NextResponse.json({ error: "Category id required." }, { status: 400 });
  }

  const { error } = await guard.admin.from("categories").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/", "layout");
  revalidatePath("/shop");
  revalidatePath("/category/[slug]", "page");
  return NextResponse.json({ deleted: true });
}
