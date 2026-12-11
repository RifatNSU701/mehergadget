import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;

  const { data: customer, error: custErr } = await guard.admin
    .from("customers")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (custErr) {
    return NextResponse.json({ error: custErr.message }, { status: 500 });
  }
  if (!customer) {
    return NextResponse.json({ error: "Customer not found." }, { status: 404 });
  }

  const { data: orders } = await guard.admin
    .from("orders")
    .select("id, order_number, total_amount, order_status, payment_status, created_at")
    .or(`customer_id.eq.${id},customer_phone.eq.${customer.phone}`)
    .order("created_at", { ascending: false });

  return NextResponse.json({
    customer,
    orders: orders ?? [],
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;

  let body: {
    is_blocked?: boolean;
    block_reason?: string;
    admin_notes?: string;
  };
  try {
    body = (await request.json()) as {
      is_blocked?: boolean;
      block_reason?: string;
      admin_notes?: string;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (body.is_blocked === true && !(body.block_reason ?? "").trim()) {
    return NextResponse.json(
      { error: "Please provide a reason before blocking a customer." },
      { status: 400 }
    );
  }

  const updateFields: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (typeof body.is_blocked === "boolean") {
    updateFields.is_blocked = body.is_blocked;
    updateFields.block_reason = body.is_blocked
      ? (body.block_reason ?? "").trim()
      : "";
  } else if (typeof body.block_reason === "string") {
    updateFields.block_reason = body.block_reason.trim();
  }

  if (typeof body.admin_notes === "string") {
    updateFields.admin_notes = body.admin_notes;
  }

  const { data: updated, error } = await guard.admin
    .from("customers")
    .update(updateFields)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { error: error?.message || "Failed to update customer." },
      { status: 500 }
    );
  }

  return NextResponse.json({ customer: updated });
}
