import { NextResponse } from "next/server";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/phone";
import { requireCustomerApi } from "@/lib/supabase/requireCustomerApi";

export async function GET() {
  const guard = await requireCustomerApi();
  if (!guard.ok) return guard.response;

  const { data: customer } = await guard.admin
    .from("customers")
    .select(
      "id, auth_user_id, full_name, phone, email, default_address, total_orders, total_spent, created_at, updated_at"
    )
    .eq("auth_user_id", guard.user.id)
    .maybeSingle();

  if (!customer) {
    return NextResponse.json({
      profile: {
        id: "",
        full_name: String(guard.user.user_metadata?.full_name ?? ""),
        phone: String(guard.user.user_metadata?.phone ?? ""),
        email: guard.user.email ?? "",
        default_address: "",
        total_orders: 0,
        total_spent: 0,
      },
    });
  }

  return NextResponse.json({
    profile: {
      ...customer,
      email: customer.email || guard.user.email || "",
    },
  });
}

export async function PATCH(request: Request) {
  const guard = await requireCustomerApi();
  if (!guard.ok) return guard.response;

  let body: {
    full_name?: string;
    phone?: string;
    default_address?: string;
  };
  try {
    body = (await request.json()) as {
      full_name?: string;
      phone?: string;
      default_address?: string;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const fullName = (body.full_name ?? "").trim();
  const normalizedPhone = normalizeBdPhone(body.phone ?? "");
  const defaultAddress = (body.default_address ?? "").trim();

  if (fullName.length < 2) {
    return NextResponse.json(
      { error: "Full name must be at least 2 characters." },
      { status: 400 }
    );
  }

  if (!isValidBdPhone(normalizedPhone)) {
    return NextResponse.json(
      { error: "Enter a valid 11-digit Bangladeshi mobile number." },
      { status: 400 }
    );
  }

  const { data: existingOwn } = await guard.admin
    .from("customers")
    .select("id")
    .eq("auth_user_id", guard.user.id)
    .maybeSingle();

  // Check phone collision with another customer
  const { data: phoneOwner } = await guard.admin
    .from("customers")
    .select("id, auth_user_id")
    .eq("phone", normalizedPhone)
    .maybeSingle();

  if (
    phoneOwner &&
    phoneOwner.auth_user_id &&
    phoneOwner.auth_user_id !== guard.user.id
  ) {
    return NextResponse.json(
      { error: "This mobile number is already registered to another account." },
      { status: 409 }
    );
  }

  if (existingOwn) {
    const { data: updated, error } = await guard.admin
      .from("customers")
      .update({
        full_name: fullName,
        phone: normalizedPhone,
        default_address: defaultAddress,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingOwn.id)
      .select(
        "id, auth_user_id, full_name, phone, email, default_address, total_orders, total_spent"
      )
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: error?.message || "Failed to update profile." },
        { status: 500 }
      );
    }

    return NextResponse.json({ profile: updated });
  }

  if (phoneOwner && !phoneOwner.auth_user_id) {
    const { data: linked, error } = await guard.admin
      .from("customers")
      .update({
        auth_user_id: guard.user.id,
        full_name: fullName,
        email: guard.user.email ?? "",
        default_address: defaultAddress,
        updated_at: new Date().toISOString(),
      })
      .eq("id", phoneOwner.id)
      .select(
        "id, auth_user_id, full_name, phone, email, default_address, total_orders, total_spent"
      )
      .single();

    if (error || !linked) {
      return NextResponse.json(
        { error: error?.message || "Failed to link profile." },
        { status: 500 }
      );
    }

    return NextResponse.json({ profile: linked });
  }

  const { data: created, error } = await guard.admin
    .from("customers")
    .insert({
      auth_user_id: guard.user.id,
      full_name: fullName,
      phone: normalizedPhone,
      email: guard.user.email ?? "",
      default_address: defaultAddress,
      total_orders: 0,
      total_spent: 0,
      is_blocked: false,
    })
    .select(
      "id, auth_user_id, full_name, phone, email, default_address, total_orders, total_spent"
    )
    .single();

  if (error || !created) {
    return NextResponse.json(
      { error: error?.message || "Failed to create profile." },
      { status: 500 }
    );
  }

  return NextResponse.json({ profile: created });
}
