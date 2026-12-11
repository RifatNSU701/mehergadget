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
    .from("brands")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ brands: data ?? [] });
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

  const name = String(body.name ?? "").trim();
  const slug = slugify(String(body.slug ?? name));
  if (!name || !slug) {
    return NextResponse.json(
      { error: "Brand name and slug are required." },
      { status: 400 }
    );
  }

  const payload = {
    slug,
    name,
    logo_url: String(body.logo_url ?? "").trim(),
    tagline_en: String(body.tagline_en ?? "").trim(),
    tagline_bn: String(body.tagline_bn ?? "").trim(),
    sort_order: Number(body.sort_order) || 1,
    is_active: body.is_active !== false,
  };

  let res;
  if (body.id) {
    res = await guard.admin
      .from("brands")
      .update(payload)
      .eq("id", String(body.id))
      .select("*")
      .single();
  } else {
    res = await guard.admin
      .from("brands")
      .upsert(payload, { onConflict: "slug" })
      .select("*")
      .single();
  }

  if (res.error || !res.data) {
    return NextResponse.json(
      { error: res.error?.message || "Failed to save brand." },
      { status: 500 }
    );
  }

  revalidatePath("/");
  revalidatePath("/shop");
  return NextResponse.json({ brand: res.data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") ?? "").trim();
  if (!id) {
    return NextResponse.json({ error: "Brand id required." }, { status: 400 });
  }

  const { error } = await guard.admin.from("brands").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/");
  revalidatePath("/shop");
  return NextResponse.json({ deleted: true });
}
