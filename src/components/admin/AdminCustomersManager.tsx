"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Ban, CheckCircle2, Loader2, Search, ShieldCheck, X } from "lucide-react";
import { formatBDT } from "@/lib/i18n";
import type { Customer } from "@/types/store";

interface CustomerOrderSummary {
  id: string;
  order_number: string;
  total_amount: number;
  order_status: string;
  payment_status: string;
  created_at: string;
}

export function AdminCustomersManager({
  initialCustomers,
}: {
  initialCustomers: Customer[];
}) {
  const [customers, setCustomers] = useState(initialCustomers);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "blocked">(
    "all"
  );

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null
  );
  const [customerOrders, setCustomerOrders] = useState<CustomerOrderSummary[]>(
    []
  );
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter === "active" && c.is_blocked) return false;
      if (statusFilter === "blocked" && !c.is_blocked) return false;
      if (q) {
        const hay = `${c.full_name} ${c.phone} ${c.default_address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [customers, query, statusFilter]);

  const openCustomerDrawer = async (customer: Customer) => {
    setSelectedCustomer(customer);
    setAdminNotes(customer.admin_notes ?? "");
    setBlockReason(customer.block_reason ?? "");
    setDrawerError(null);
    setCustomerOrders([]);
    setLoadingDetail(true);

    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`);
      if (res.ok) {
        const data = (await res.json()) as {
          customer?: Customer;
          orders?: CustomerOrderSummary[];
        };
        if (data.customer) setSelectedCustomer(data.customer);
        setCustomerOrders(data.orders ?? []);
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  const updateCustomerRecord = async (payload: {
    is_blocked?: boolean;
    block_reason?: string;
    admin_notes?: string;
  }) => {
    if (!selectedCustomer) return;
    setDrawerError(null);
    setSaving(true);

    try {
      const res = await fetch(`/api/admin/customers/${selectedCustomer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        customer?: Customer;
        error?: string;
      };
      if (!res.ok || !data.customer) {
        throw new Error(data.error || "Failed to update customer.");
      }

      setSelectedCustomer(data.customer);
      setBlockReason(data.customer.block_reason ?? "");
      setCustomers((prev) =>
        prev.map((c) => (c.id === data.customer!.id ? data.customer! : c))
      );
    } catch (err) {
      setDrawerError(
        err instanceof Error ? err.message : "Could not update customer."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E5E0D8] pb-4">
        <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
          Customers & Fake-Order Control ({filtered.length})
        </h1>
        <p className="text-xs text-[#6B655E]">
          Inspect repeat buyer history, add internal notes, or block abusive COD phone numbers.
        </p>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-[#E5E0D8] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B655E]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, phone, or area..."
            className="h-9.5 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-8 pr-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(["all", "active", "blocked"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-md border px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                statusFilter === status
                  ? "border-[#1C1917] bg-[#1C1917] text-white"
                  : "border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E]"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E0D8] bg-[#FAF9F7] text-[11px] uppercase tracking-wider text-[#6B655E]">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Total Spent</th>
              <th className="px-4 py-3">Last Updated</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D8]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-xs text-[#6B655E]"
                >
                  No customers found.
                </td>
              </tr>
            ) : (
              filtered.map((customer) => (
                <tr
                  key={customer.id}
                  onClick={() => void openCustomerDrawer(customer)}
                  className="cursor-pointer hover:bg-[#FAF9F7]"
                >
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#1C1917]">
                      {customer.full_name}
                    </p>
                    <p className="truncate max-w-[240px] text-[11px] text-[#6B655E]">
                      {customer.default_address}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#1C1917] tabular-nums">
                    {customer.phone}
                  </td>
                  <td className="px-4 py-3 font-bold tabular-nums">
                    {customer.total_orders}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#1C1917] tabular-nums">
                    {formatBDT(customer.total_spent, "en")}
                  </td>
                  <td className="px-4 py-3 text-[#6B655E]">
                    {customer.updated_at
                      ? new Date(customer.updated_at).toLocaleDateString()
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded border px-2 py-0.5 text-[10.5px] font-semibold ${
                        customer.is_blocked
                          ? "border-red-200 bg-red-50 text-red-700"
                          : "border-emerald-200 bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {customer.is_blocked ? "Blocked" : "Active"}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden space-y-2.5">
        {filtered.map((customer) => (
          <button
            key={customer.id}
            type="button"
            onClick={() => void openCustomerDrawer(customer)}
            className="w-full text-left rounded-lg border border-[#E5E0D8] bg-white p-3.5 space-y-2 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#1C1917]">
                {customer.full_name}
              </p>
              <span
                className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                  customer.is_blocked
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                {customer.is_blocked ? "Blocked" : "Active"}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#6B655E]">
              <span className="tabular-nums font-medium text-[#1C1917]">
                {customer.phone}
              </span>
              <span className="tabular-nums font-bold text-[#1C1917]">
                {customer.total_orders} orders •{" "}
                {formatBDT(customer.total_spent, "en")}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Customer Detail Slide-Over Drawer */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50">
          <div
            onClick={() => setSelectedCustomer(null)}
            className="absolute inset-0 bg-[#1C1917]/50"
          />

          <aside
            role="dialog"
            aria-modal="true"
            className="absolute inset-y-0 right-0 flex w-full sm:max-w-md flex-col border-l border-[#E5E0D8] bg-white"
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D8] bg-[#1C1917] px-4 py-3.5 text-white">
              <div>
                <h2 className="text-sm font-bold">{selectedCustomer.full_name}</h2>
                <p className="text-xs text-stone-300 tabular-nums">
                  {selectedCustomer.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close customer drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#3E3834] text-stone-300 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {drawerError && (
                <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {drawerError}
                </div>
              )}

              {/* Summary */}
              <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B655E]">Status</span>
                  <span
                    className={`font-bold ${
                      selectedCustomer.is_blocked
                        ? "text-red-700"
                        : "text-emerald-700"
                    }`}
                  >
                    {selectedCustomer.is_blocked ? "Blocked" : "Active"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B655E]">Total Orders</span>
                  <span className="font-bold text-[#1C1917] tabular-nums">
                    {selectedCustomer.total_orders}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B655E]">Lifetime Spent</span>
                  <span className="font-bold text-[#1C1917] tabular-nums">
                    {formatBDT(selectedCustomer.total_spent, "en")}
                  </span>
                </div>
                <p className="pt-1 text-[#6B655E]">
                  <span className="font-semibold text-[#1C1917]">Address:</span>{" "}
                  {selectedCustomer.default_address}
                </p>
              </div>

              {/* Block / Unblock Control */}
              <div className="rounded-lg border border-[#E5E0D8] bg-white p-3.5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                  Fake-Order Protection
                </h3>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B655E]">
                    Block Reason (required to block)
                  </label>
                  <input
                    type="text"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="e.g., Repeated fake COD order"
                    className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
                  />
                </div>

                {selectedCustomer.is_blocked ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void updateCustomerRecord({
                        is_blocked: false,
                        block_reason: "",
                      })
                    }
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-emerald-600 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-600 hover:text-white cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Unblock Customer</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void updateCustomerRecord({
                        is_blocked: true,
                        block_reason: blockReason,
                      })
                    }
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-red-600 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
                  >
                    <Ban className="h-4 w-4" aria-hidden="true" />
                    <span>Block Customer Phone</span>
                  </button>
                )}
              </div>

              {/* Admin Notes */}
              <div className="rounded-lg border border-[#E5E0D8] bg-white p-3.5 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                  Admin Notes
                </h3>
                <textarea
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="VIP buyer notes, delivery preferences..."
                  className="w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] p-2.5 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void updateCustomerRecord({ admin_notes: adminNotes })
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded bg-[#1C1917] px-3 text-xs font-semibold text-white hover:bg-[#C2592B] cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Save Notes</span>
                </button>
              </div>

              {/* Order History */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                  Order History
                </h3>
                {loadingDetail ? (
                  <p className="text-xs text-[#6B655E]">Loading orders...</p>
                ) : customerOrders.length === 0 ? (
                  <p className="text-xs text-[#6B655E]">No orders found.</p>
                ) : (
                  <ul className="divide-y divide-[#E5E0D8] rounded-lg border border-[#E5E0D8]">
                    {customerOrders.map((ord) => (
                      <li
                        key={ord.id}
                        className="flex items-center justify-between p-3 text-xs"
                      >
                        <div>
                          <Link
                            href={`/admin/orders/${ord.id}`}
                            className="font-mono font-bold text-[#C2592B] hover:underline"
                          >
                            {ord.order_number}
                          </Link>
                          <p className="text-[11px] capitalize text-[#6B655E]">
                            {ord.order_status} •{" "}
                            {new Date(ord.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <span className="font-bold text-[#1C1917] tabular-nums">
                          {formatBDT(ord.total_amount, "en")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
