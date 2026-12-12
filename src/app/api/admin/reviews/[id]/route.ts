import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  let body: { is_approved?: boolean };
  try {
    body = (await request.json()) as { is_approved?: boolean };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (typeof body.is_approved !== "boolean") {
    return NextResponse.json(
      { error: "is_approved boolean is required." },
      { status: 400 }
    );
  }

  const { data, error } = await guard.admin
    .from("product_reviews")
    .update({ is_approved: body.is_approved })
    .eq("id", id)
    .select("*, products(name_en, slug)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ review: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const { error } = await guard.admin
    .from("product_reviews")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
