import { Suspense } from "react";
import { connection } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { CouponRecord } from "@/types/store";
import { AdminCouponsManager } from "@/components/admin/AdminCouponsManager";

async function AdminCouponsLoader() {
  await connection();
  const admin = createAdminSupabaseClient();
  let coupons: CouponRecord[] = [];
  if (admin) {
    const { data } = await admin
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });
    coupons = (data ?? []) as CouponRecord[];
  }
  return <AdminCouponsManager initialCoupons={coupons} />;
}

export default function AdminCouponsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">Loading coupons...</div>
      }
    >
      <AdminCouponsLoader />
    </Suspense>
  );
}
