import { NextResponse } from "next/server";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/phone";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  let body: {
    userId?: string;
    email?: string;
    fullName?: string;
    phone?: string;
  };
  try {
    body = (await request.json()) as {
      userId?: string;
      email?: string;
      fullName?: string;
      phone?: string;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  // Prefer authenticated session cookie; fallback to verifying freshly signed-up auth user
  const sessionClient = await createServerSupabaseClient();
  const {
    data: { user: sessionUser },
  } = (await sessionClient?.auth.getUser()) ?? { data: { user: null } };

  let verifiedUser = sessionUser;

  if (!verifiedUser && body.userId && body.email) {
    const { data: authLookup } = await admin.auth.admin.getUserById(
      body.userId
    );
    const candidate = authLookup?.user;
    if (
      candidate &&
      candidate.email?.toLowerCase() === body.email.trim().toLowerCase()
    ) {
      const ageMs = Date.now() - new Date(candidate.created_at).getTime();
      if (ageMs <= 5 * 60 * 1000) {
        verifiedUser = candidate;
      }
    }
  }

  if (!verifiedUser) {
    return NextResponse.json(
      { error: "Authentication required to sync profile." },
      { status: 401 }
    );
  }

  const fullName =
    (body.fullName ?? "").trim() ||
    String(verifiedUser.user_metadata?.full_name ?? "").trim() ||
    verifiedUser.email?.split("@")[0] ||
    "Customer";
  const rawPhone =
    body.phone ?? String(verifiedUser.user_metadata?.phone ?? "");
  const normalizedPhone = normalizeBdPhone(rawPhone);
  const email = (verifiedUser.email ?? body.email ?? "").trim().toLowerCase();

  // Check if customer already linked by auth_user_id
  const { data: byAuth } = await admin
    .from("customers")
    .select("*")
    .eq("auth_user_id", verifiedUser.id)
    .maybeSingle();

  if (byAuth) {
    return NextResponse.json({ customer: byAuth });
  }

  if (normalizedPhone && isValidBdPhone(normalizedPhone)) {
    const { data: byPhone } = await admin
      .from("customers")
      .select("*")
      .eq("phone", normalizedPhone)
      .maybeSingle();

    if (byPhone) {
      if (byPhone.auth_user_id && byPhone.auth_user_id !== verifiedUser.id) {
        return NextResponse.json(
          { error: "This mobile number is already linked to another account." },
          { status: 409 }
        );
      }

      const { data: linked, error: linkErr } = await admin
        .from("customers")
        .update({
          auth_user_id: verifiedUser.id,
          full_name: byPhone.full_name || fullName,
          email: byPhone.email || email,
          updated_at: new Date().toISOString(),
        })
        .eq("id", byPhone.id)
        .select("*")
        .single();

      if (linkErr) {
        return NextResponse.json({ error: linkErr.message }, { status: 500 });
      }

      // Connect any previous guest orders placed with this mobile number
      await admin
        .from("orders")
        .update({ user_id: verifiedUser.id })
        .eq("customer_phone", normalizedPhone)
        .is("user_id", null);

      return NextResponse.json({ customer: linked });
    }
  }

  if (!isValidBdPhone(normalizedPhone)) {
    return NextResponse.json(
      { error: "A valid 11-digit Bangladeshi mobile number is required." },
      { status: 400 }
    );
  }

  const { data: created, error: createErr } = await admin
    .from("customers")
    .insert({
      auth_user_id: verifiedUser.id,
      full_name: fullName,
      phone: normalizedPhone,
      email,
      default_address: "",
      total_orders: 0,
      total_spent: 0,
      is_blocked: false,
    })
    .select("*")
    .single();

  if (createErr || !created) {
    return NextResponse.json(
      { error: createErr?.message || "Failed to create customer profile." },
      { status: 500 }
    );
  }

  await admin
    .from("orders")
    .update({ user_id: verifiedUser.id })
    .eq("customer_phone", normalizedPhone)
    .is("user_id", null);

  return NextResponse.json({ customer: created }, { status: 201 });
}
