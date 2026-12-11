import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  AdminOrderDetail,
  type AdminOrderDetailRecord,
} from "@/components/admin/AdminOrderDetail";

async function AdminOrderDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const admin = createAdminSupabaseClient();
  if (!admin) notFound();

  const { data } = await admin
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();

  return <AdminOrderDetail initialOrder={data as AdminOrderDetailRecord} />;
}

export default function AdminOrderDetailPage({
  params,
}: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">Loading order...</div>
      }
    >
      <AdminOrderDetailLoader params={params} />
    </Suspense>
  );
}
