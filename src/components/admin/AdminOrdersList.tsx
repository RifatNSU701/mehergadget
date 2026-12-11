"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { formatBDT } from "@/lib/i18n";

export interface AdminOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_zone: "dhaka" | "nationwide";
  payment_method: string;
  payment_status: string;
  mobile_wallet: string;
  transaction_id: string;
  total_amount: number;
  advance_paid: number;
  due_amount: number;
  order_status: string;
  created_at: string;
  order_items?: Array<{ id: string }>;
}

const ORDER_STATUS_TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "processing", label: "Processing" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
] as const;

const PAYMENT_STATUS_TABS = [
  { id: "all", label: "All Payments" },
  { id: "unpaid", label: "Unpaid" },
  { id: "pending_verification", label: "Pending Verification" },
  { id: "verified", label: "Verified" },
  { id: "paid", label: "Paid" },
] as const;

const STATUS_BADGE: Record<string, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  confirmed: "border-[#C2592B]/25 bg-[#F7EBE4] text-[#9E441E]",
  processing: "border-[#E5E0D8] bg-stone-100 text-[#1C1917]",
  shipped: "border-blue-200 bg-blue-50 text-blue-800",
  delivered: "border-emerald-200 bg-emerald-50 text-emerald-800",
  cancelled: "border-red-200 bg-red-50 text-red-700",
};

export function AdminOrdersList({
  initialOrders,
}: {
  initialOrders: AdminOrderRow[];
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialOrders.filter((ord) => {
      if (statusFilter !== "all" && ord.order_status !== statusFilter) {
        return false;
      }
      if (paymentFilter !== "all" && ord.payment_status !== paymentFilter) {
        return false;
      }
      if (q) {
        const hay = `${ord.order_number} ${ord.customer_name} ${ord.customer_phone} ${ord.transaction_id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialOrders, query, statusFilter, paymentFilter]);

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E5E0D8] pb-4">
        <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
          Orders & Payment Verification ({filtered.length})
        </h1>
        <p className="text-xs text-[#6B655E]">
          Verify bKash/Nagad TrxIDs, update dispatch status, and print invoices.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="rounded-lg border border-[#E5E0D8] bg-white p-3.5 space-y-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B655E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Order ID, customer name, phone, or TrxID..."
              className="h-9.5 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-8 pr-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="h-9.5 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917] sm:col-span-4"
          >
            {PAYMENT_STATUS_TABS.map((tab) => (
              <option key={tab.id} value={tab.id}>
                {tab.label}
              </option>
            ))}
          </select>
        </div>

        {/* Status Tabs */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {ORDER_STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? "border-[#1C1917] bg-[#1C1917] text-white"
                    : "border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E] hover:border-[#C2592B] hover:text-[#C2592B]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E0D8] bg-[#FAF9F7] text-[11px] uppercase tracking-wider text-[#6B655E]">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Total / Due</th>
                <th className="px-4 py-3">Order Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-xs text-[#6B655E]"
                  >
                    No orders match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#FAF9F7]/70">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-[#1C1917]">
                        {ord.order_number}
                      </p>
                      <p className="text-[10.5px] text-[#6B655E]">
                        {new Date(ord.created_at).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#1C1917]">
                        {ord.customer_name}
                      </p>
                      <p className="text-[11px] text-[#6B655E] tabular-nums">
                        {ord.customer_phone}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold uppercase text-[#1C1917]">
                        {ord.payment_method}
                        {ord.transaction_id ? ` • ${ord.transaction_id}` : ""}
                      </p>
                      <span
                        className={`mt-0.5 inline-flex rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                          ord.payment_status === "pending_verification"
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : ord.payment_status === "paid" ||
                                ord.payment_status === "verified"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E]"
                        }`}
                      >
                        {ord.payment_status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <p className="font-bold text-[#1C1917]">
                        {formatBDT(ord.total_amount, "en")}
                      </p>
                      <p className="text-[11px] text-[#6B655E]">
                        Due: {formatBDT(ord.due_amount, "en")}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded border px-2 py-0.5 text-[10.5px] font-semibold capitalize ${
                          STATUS_BADGE[ord.order_status] ??
                          "border-[#E5E0D8] bg-[#FAF9F7]"
                        }`}
                      >
                        {ord.order_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/orders/${ord.id}`}
                        className="inline-flex h-8 items-center rounded border border-[#E5E0D8] bg-white px-3 text-xs font-semibold text-[#C2592B] hover:border-[#C2592B]"
                      >
                        Manage →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden space-y-2.5">
        {filtered.map((ord) => (
          <Link
            key={ord.id}
            href={`/admin/orders/${ord.id}`}
            className="block rounded-lg border border-[#E5E0D8] bg-white p-3.5 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#1C1917]">
                {ord.order_number}
              </span>
              <span
                className={`rounded border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                  STATUS_BADGE[ord.order_status] ??
                  "border-[#E5E0D8] bg-[#FAF9F7]"
                }`}
              >
                {ord.order_status}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-[#1C1917]">
                  {ord.customer_name}
                </p>
                <p className="text-[11px] text-[#6B655E] tabular-nums">
                  {ord.customer_phone}
                </p>
              </div>
              <div className="text-right tabular-nums">
                <p className="font-bold text-[#1C1917]">
                  {formatBDT(ord.total_amount, "en")}
                </p>
                <p className="text-[10.5px] uppercase text-[#9E441E]">
                  {ord.payment_method} • {ord.payment_status.replace("_", " ")}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
