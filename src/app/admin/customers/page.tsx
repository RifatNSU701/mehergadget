import { Suspense } from "react";
import { connection } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Customer } from "@/types/store";
import { AdminCustomersManager } from "@/components/admin/AdminCustomersManager";

async function AdminCustomersLoader() {
  await connection();
  const admin = createAdminSupabaseClient();

  let customers: Customer[] = [];
  if (admin) {
    const { data } = await admin
      .from("customers")
      .select("*")
      .order("updated_at", { ascending: false });
    customers = (data ?? []) as Customer[];
  }

  return <AdminCustomersManager initialCustomers={customers} />;
}

export default function AdminCustomersPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">Loading customers...</div>
      }
    >
      <AdminCustomersLoader />
    </Suspense>
  );
}
