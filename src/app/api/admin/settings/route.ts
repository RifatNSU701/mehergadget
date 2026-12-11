import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

export async function GET() {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.admin
    .from("store_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ settings: data });
}

export async function PUT(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const payload = {
    id: "default",
    store_name: String(body.store_name ?? "MeherGadget").trim(),
    tagline_en: String(body.tagline_en ?? "").trim(),
    tagline_bn: String(body.tagline_bn ?? "").trim(),
    hotline: String(body.hotline ?? "").trim(),
    whatsapp_number: String(body.whatsapp_number ?? "").trim(),
    email: String(body.email ?? "").trim(),
    showroom_address_en: String(body.showroom_address_en ?? "").trim(),
    showroom_address_bn: String(body.showroom_address_bn ?? "").trim(),
    delivery_inside_dhaka: Math.max(
      0,
      Math.round(Number(body.delivery_inside_dhaka) || 0)
    ),
    delivery_outside_dhaka: Math.max(
      0,
      Math.round(Number(body.delivery_outside_dhaka) || 0)
    ),
    bkash_number: String(body.bkash_number ?? "").trim(),
    bkash_type: String(body.bkash_type ?? "Merchant / Payment").trim(),
    nagad_number: String(body.nagad_number ?? "").trim(),
    nagad_type: String(body.nagad_type ?? "Personal / Send Money").trim(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await guard.admin
    .from("store_settings")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Failed to update store settings." },
      { status: 500 }
    );
  }

  revalidatePath("/", "layout");
  revalidatePath("/checkout");
  return NextResponse.json({ settings: data });
}
