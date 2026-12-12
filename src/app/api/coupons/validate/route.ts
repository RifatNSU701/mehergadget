import { NextResponse } from "next/server";
import { validateCouponOnServer } from "@/lib/couponValidator";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase admin client is not configured." },
      { status: 503 }
    );
  }

  let body: { code?: string; subtotal?: number; lang?: "en" | "bn" };
  try {
    body = (await request.json()) as {
      code?: string;
      subtotal?: number;
      lang?: "en" | "bn";
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const lang = body.lang === "bn" ? "bn" : "en";
  const subtotal = Math.max(0, Math.round(Number(body.subtotal ?? 0)));

  const result = await validateCouponOnServer(
    admin,
    body.code ?? "",
    subtotal,
    lang
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    valid: true,
    code: result.coupon.code,
    discountType: result.coupon.discount_type,
    discountValue: result.coupon.discount_value,
    discountAmount: result.discountAmount,
  });
}
