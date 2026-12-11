import { Suspense } from "react";
import { connection } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  AdminOrdersList,
  type AdminOrderRow,
} from "@/components/admin/AdminOrdersList";

async function AdminOrdersLoader() {
  await connection();
  const admin = createAdminSupabaseClient();

  let orders: AdminOrderRow[] = [];
  if (admin) {
    const { data } = await admin
      .from("orders")
      .select("*, order_items(id)")
      .order("created_at", { ascending: false });
    orders = (data ?? []) as AdminOrderRow[];
  }

  return <AdminOrdersList initialOrders={orders} />;
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">Loading orders...</div>
      }
    >
      <AdminOrdersLoader />
    </Suspense>
  );
}
