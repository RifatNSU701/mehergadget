import type { SupabaseClient } from "@supabase/supabase-js";
import { formatBDT } from "@/lib/i18n";
import type { CouponRecord } from "@/types/store";

export type ServerCouponValidationResult =
  | {
      ok: true;
      coupon: CouponRecord;
      discountAmount: number;
    }
  | {
      ok: false;
      error: string;
      status: number;
    };

export async function validateCouponOnServer(
  admin: SupabaseClient,
  rawCode: string,
  subtotal: number,
  lang: "en" | "bn" = "en"
): Promise<ServerCouponValidationResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return {
      ok: false,
      status: 400,
      error:
        lang === "bn"
          ? "অনুগ্রহ করে একটি প্রোমো কোড লিখুন।"
          : "Please enter a promo code.",
    };
  }

  const { data, error } = await admin
    .from("coupons")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (error) {
    console.error("[validateCouponOnServer] query failed", error);
    return {
      ok: false,
      status: 500,
      error:
        lang === "bn"
          ? "প্রোমো কোড যাচাই করা যায়নি।"
          : "Could not verify promo code right now.",
    };
  }

  const coupon = data as CouponRecord | null;
  if (!coupon || !coupon.is_active) {
    return {
      ok: false,
      status: 404,
      error:
        lang === "bn"
          ? "এই প্রোমো কোডটি সঠিক নয় বা বর্তমানে নিষ্ক্রিয়।"
          : "This promo code is invalid or inactive.",
    };
  }

  if (coupon.expires_at) {
    const expMs = new Date(coupon.expires_at).getTime();
    if (!Number.isNaN(expMs) && expMs <= Date.now()) {
      return {
        ok: false,
        status: 400,
        error:
          lang === "bn"
            ? "এই প্রোমো কোডটির মেয়াদ শেষ হয়ে গেছে।"
            : "This promo code has expired.",
      };
    }
  }

  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return {
      ok: false,
      status: 400,
      error:
        lang === "bn"
          ? "এই প্রোমো কোডটির ব্যবহারের সীমা শেষ হয়ে গেছে।"
          : "This promo code has reached its usage limit.",
    };
  }

  if (subtotal < coupon.min_order_amount) {
    const minStr = formatBDT(coupon.min_order_amount, lang);
    return {
      ok: false,
      status: 400,
      error:
        lang === "bn"
          ? `এই কোডটি ব্যবহার করতে ন্যূনতম ${minStr} টাকার অর্ডার প্রয়োজন।`
          : `Minimum order of ${minStr} is required to apply this code.`,
    };
  }

  let discount =
    coupon.discount_type === "percent"
      ? Math.round((subtotal * coupon.discount_value) / 100)
      : coupon.discount_value;

  if (coupon.max_discount_amount && coupon.max_discount_amount > 0) {
    discount = Math.min(discount, coupon.max_discount_amount);
  }

  discount = Math.min(subtotal, Math.max(0, Math.round(discount)));

  return {
    ok: true,
    coupon,
    discountAmount: discount,
  };
}
