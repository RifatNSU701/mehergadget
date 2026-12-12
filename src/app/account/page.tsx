import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { mapDbOrderToPublicOrder, type DbOrderRow } from "@/lib/orderMapper";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { CustomerProfileData } from "@/context/CustomerAuthContext";
import type { Order } from "@/types/store";
import { CustomerAccountView } from "@/components/account/CustomerAccountView";

async function CustomerAccountLoader() {
  await connection();

  const sessionClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = (await sessionClient?.auth.getUser()) ?? { data: { user: null } };

  if (!user) {
    redirect("/account/login");
  }

  const admin = createAdminSupabaseClient();

  let profile: CustomerProfileData = {
    id: "",
    full_name: String(user.user_metadata?.full_name ?? ""),
    phone: String(user.user_metadata?.phone ?? ""),
    email: user.email ?? "",
    default_address: "",
  };
  let orders: Order[] = [];

  if (admin) {
    const { data: customer } = await admin
      .from("customers")
      .select(
        "id, full_name, phone, email, default_address, total_orders, total_spent"
      )
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customer) {
      profile = {
        ...customer,
        email: customer.email || user.email || "",
      };
    }

    const filterExpr = customer?.phone
      ? `user_id.eq.${user.id},customer_phone.eq.${customer.phone}`
      : `user_id.eq.${user.id}`;

    const { data: orderRows } = await admin
      .from("orders")
      .select(
        "id, order_number, customer_id, customer_name, customer_phone, delivery_zone, delivery_address, delivery_note, payment_method, payment_status, mobile_wallet, sender_number, transaction_id, subtotal, delivery_fee, coupon_code, discount_amount, advance_paid, total_amount, due_amount, order_status, created_at, order_items(*)"
      )
      .or(filterExpr)
      .order("created_at", { ascending: false });

    orders = ((orderRows ?? []) as DbOrderRow[]).map(mapDbOrderToPublicOrder);
  }

  return (
    <CustomerAccountView initialProfile={profile} initialOrders={orders} />
  );
}

export default function CustomerAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#6B655E]">
          Loading your account...
        </div>
      }
    >
      <CustomerAccountLoader />
    </Suspense>
  );
}
