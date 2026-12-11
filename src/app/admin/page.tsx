import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  DollarSign,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import { formatBDT } from "@/lib/i18n";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface RecentOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  total_amount: number;
  order_status: string;
  payment_status: string;
  created_at: string;
}

interface LowStockVariantRow {
  id: string;
  sku: string;
  color_name: string;
  storage: string;
  stock_qty: number;
  product_id: string;
  products?: {
    name_en: string;
  } | null;
}

const ORDER_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-[#F7EBE4] text-[#9E441E] border-[#C2592B]/25",
  processing: "bg-stone-100 text-[#1C1917] border-[#E5E0D8]",
  shipped: "bg-blue-50 text-blue-800 border-blue-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

async function AdminOverviewContent() {
  await connection();

  const sessionClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = (await sessionClient?.auth.getUser()) ?? { data: { user: null } };

  const admin = createAdminSupabaseClient();

  let totalRevenue = 0;
  let totalOrders = 0;
  let pendingOrders = 0;
  let totalProducts = 0;
  let lowStockCount = 0;
  let totalCustomers = 0;
  let blockedCustomers = 0;
  let recentOrders: RecentOrderRow[] = [];
  let lowStockVariants: LowStockVariantRow[] = [];

  if (admin) {
    const [
      prodRes,
      ordersRes,
      custRes,
      recentRes,
      lowStockRes,
    ] = await Promise.all([
      admin.from("products").select("id", { count: "exact", head: true }),
      admin
        .from("orders")
        .select("id, total_amount, order_status"),
      admin
        .from("customers")
        .select("id, is_blocked"),
      admin
        .from("orders")
        .select(
          "id, order_number, customer_name, customer_phone, total_amount, order_status, payment_status, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(8),
      admin
        .from("product_variants")
        .select("id, sku, color_name, storage, stock_qty, product_id, products(name_en)")
        .lte("stock_qty", 3)
        .eq("is_active", true)
        .order("stock_qty", { ascending: true })
        .limit(8),
    ]);

    totalProducts = prodRes.count ?? 0;

    const allOrders = ordersRes.data ?? [];
    totalOrders = allOrders.length;
    pendingOrders = allOrders.filter((o) => o.order_status === "pending").length;
    totalRevenue = allOrders
      .filter((o) => o.order_status !== "cancelled")
      .reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);

    const allCustomers = custRes.data ?? [];
    totalCustomers = allCustomers.length;
    blockedCustomers = allCustomers.filter((c) => c.is_blocked).length;

    recentOrders = (recentRes.data ?? []) as RecentOrderRow[];
    lowStockVariants = (lowStockRes.data ?? []) as unknown as LowStockVariantRow[];
    lowStockCount = lowStockVariants.length;
  }

  return (
    <div className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E0D8] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
            Operations Overview
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#6B655E]">
            Signed in as{" "}
            <span className="font-semibold text-[#1C1917]">
              {user?.email ?? "Admin"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/products/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#C2592B] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Product</span>
          </Link>
          <Link
            href="/admin/orders"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-white px-3.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B]"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
            <span>Manage Orders</span>
          </Link>
          <Link
            href="/admin/settings"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-white px-3.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B]"
          >
            <Settings className="h-3.5 w-3.5 text-[#6B655E]" aria-hidden="true" />
            <span>Store Settings</span>
          </Link>
        </div>
      </div>

      {/* 6 Operational KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="rounded-lg border border-[#E5E0D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6B655E]">
              Total Revenue
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#C2592B]/20 bg-[#F7EBE4] text-[#9E441E]">
              <DollarSign className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-[#1C1917] tabular-nums">
            {formatBDT(totalRevenue, "en")}
          </p>
          <p className="mt-1 text-[11px] text-[#6B655E]">
            Excludes cancelled orders
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E0D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6B655E]">
              Total Orders
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E0D8] bg-[#FAF9F7] text-[#1C1917]">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-[#1C1917] tabular-nums">
            {totalOrders}
          </p>
          <p className="mt-1 text-[11px] text-[#6B655E]">
            All-time checkout records
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E0D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6B655E]">
              Pending Orders
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-800">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-[#1C1917] tabular-nums">
            {pendingOrders}
          </p>
          <p className="mt-1 text-[11px] text-[#6B655E]">
            Awaiting call / verification
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E0D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6B655E]">
              Total Products
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E0D8] bg-[#FAF9F7] text-[#1C1917]">
              <Package className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-[#1C1917] tabular-nums">
            {totalProducts}
          </p>
          <p className="mt-1 text-[11px] text-[#6B655E]">
            Catalog entries in database
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E0D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6B655E]">
              Low-Stock Variants
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-800">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-[#1C1917] tabular-nums">
            {lowStockCount}
          </p>
          <p className="mt-1 text-[11px] text-[#6B655E]">
            Variants with stock ≤ 3 units
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E0D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6B655E]">
              Total Customers
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E0D8] bg-[#FAF9F7] text-[#1C1917]">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-xl sm:text-2xl font-bold text-[#1C1917] tabular-nums">
              {totalCustomers}
            </p>
            {blockedCustomers > 0 && (
              <span className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                {blockedCustomers} Blocked
              </span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-[#6B655E]">
            Tracked by BD phone number
          </p>
        </div>
      </div>

      {/* Recent Orders + Low Stock Alerts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recent 8 Orders */}
        <section className="rounded-lg border border-[#E5E0D8] bg-white lg:col-span-8 overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E5E0D8] px-4 py-3.5">
            <h2 className="text-sm font-bold text-[#1C1917]">
              Recent 8 Orders
            </h2>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2592B] hover:underline"
            >
              <span>All Orders</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#6B655E]">
              No orders recorded in Supabase yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5E0D8] bg-[#FAF9F7] text-[11px] uppercase tracking-wider text-[#6B655E]">
                  <tr>
                    <th className="px-4 py-2.5">Order ID</th>
                    <th className="px-4 py-2.5">Customer</th>
                    <th className="px-4 py-2.5">Total</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D8]">
                  {recentOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#FAF9F7]/70">
                      <td className="px-4 py-3 font-mono font-bold text-[#1C1917] whitespace-nowrap">
                        {ord.order_number}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1C1917]">
                          {ord.customer_name}
                        </p>
                        <p className="text-[11px] text-[#6B655E] tabular-nums">
                          {ord.customer_phone}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#1C1917] tabular-nums whitespace-nowrap">
                        {formatBDT(ord.total_amount, "en")}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded border px-2 py-0.5 text-[10.5px] font-semibold capitalize ${
                            ORDER_STATUS_STYLES[ord.order_status] ??
                            "bg-stone-100 text-[#1C1917] border-[#E5E0D8]"
                          }`}
                        >
                          {ord.order_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          className="font-semibold text-[#C2592B] hover:underline"
                        >
                          Inspect →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Alert List */}
        <section className="rounded-lg border border-[#E5E0D8] bg-white lg:col-span-4 overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E5E0D8] px-4 py-3.5">
            <h2 className="text-sm font-bold text-[#1C1917]">
              Low-Stock Alerts
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-[#C2592B] hover:underline"
            >
              Inventory
            </Link>
          </div>

          {lowStockVariants.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#6B655E]">
              All active variants have healthy stock (&gt; 3 units).
            </p>
          ) : (
            <ul className="divide-y divide-[#E5E0D8]">
              {lowStockVariants.map((variant) => (
                <li
                  key={variant.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/admin/products/${variant.product_id}`}
                      className="block truncate text-xs font-bold text-[#1C1917] hover:text-[#C2592B]"
                    >
                      {variant.products?.name_en ?? variant.sku}
                    </Link>
                    <p className="truncate text-[11px] text-[#6B655E]">
                      {variant.color_name} • {variant.storage} ({variant.sku})
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                      variant.stock_qty <= 0
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {variant.stock_qty} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">
          Loading dashboard metrics...
        </div>
      }
    >
      <AdminOverviewContent />
    </Suspense>
  );
}
