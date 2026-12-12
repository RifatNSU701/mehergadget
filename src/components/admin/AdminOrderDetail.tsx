"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Phone,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { formatBDT } from "@/lib/i18n";

export interface AdminOrderDetailRecord {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_zone: "dhaka" | "nationwide";
  delivery_address: string;
  delivery_note: string;
  payment_method: string;
  payment_status: string;
  mobile_wallet: string;
  sender_number: string;
  transaction_id: string;
  subtotal: number;
  delivery_fee: number;
  coupon_code?: string | null;
  discount_amount?: number;
  advance_paid: number;
  total_amount: number;
  due_amount: number;
  order_status: string;
  stock_restored: boolean;
  admin_note: string;
  created_at: string;
  order_items: Array<{
    id: string;
    product_name_en: string;
    variant_label: string;
    sku: string;
    image_url: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }>;
}

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export function AdminOrderDetail({
  initialOrder,
}: {
  initialOrder: AdminOrderDetailRecord;
}) {
  const router = useRouter();
  const [order, setOrder] = useState(initialOrder);
  const [adminNote, setAdminNote] = useState(initialOrder.admin_note ?? "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const patchOrder = async (
    payload: {
      order_status?: string;
      payment_status?: string;
      admin_note?: string;
    },
    successLabel: string
  ) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        order?: AdminOrderDetailRecord;
        error?: string;
      };
      if (!res.ok || !data.order) {
        throw new Error(data.error || "Update failed");
      }
      setOrder(data.order);
      setFeedback(successLabel);
      router.refresh();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Could not update order."
      );
    } finally {
      setSaving(false);
    }
  };

  const cleanWaDigits = `88${order.customer_phone.replace(/\D/g, "")}`;

  return (
    <div className="space-y-5">
      {/* Screen Header (Hidden in Print) */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B655E] hover:text-[#C2592B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Orders</span>
          </Link>
          <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[#1C1917] font-mono">
            {order.order_number}
          </h1>
          <p className="text-xs text-[#6B655E]">
            Placed on {new Date(order.created_at).toLocaleString()}
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-white px-3.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
          <span>Print Invoice</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="print:hidden flex items-center gap-2 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-4 py-2.5 text-xs font-semibold text-[#9E441E]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Printable Invoice Header (Shown only when printing) */}
      <div className="hidden print:block border-b border-[#1C1917] pb-4 mb-4">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="MeherGadget"
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 rounded-lg border border-[#C2592B]/30 object-cover"
            />
            <div>
              <h2 className="text-2xl font-bold text-[#1C1917]">MeherGadget</h2>
              <p className="text-xs text-[#6B655E]">
                House 14, Road 6, Dhanmondi, Dhaka 1205 • Hotline: 01700-000000
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold font-mono">{order.order_number}</p>
            <p className="text-xs text-[#6B655E]">
              {new Date(order.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Items & Customer Info */}
        <div className="space-y-5 lg:col-span-7">
          {/* Customer Card */}
          <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                Customer & Delivery
              </h2>
              <div className="print:hidden flex items-center gap-2">
                <a
                  href={`tel:+88${order.customer_phone.replace(/\D/g, "")}`}
                  className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
                  <span>Call</span>
                </a>
                <a
                  href={`https://wa.me/${cleanWaDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B]"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div>
                <p className="text-[#6B655E]">Customer Name</p>
                <p className="font-bold text-[#1C1917]">{order.customer_name}</p>
              </div>
              <div>
                <p className="text-[#6B655E]">Mobile Number</p>
                <p className="font-bold text-[#1C1917] tabular-nums">
                  {order.customer_phone}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[#6B655E]">
                  Address ({order.delivery_zone === "dhaka" ? "Inside Dhaka" : "Outside Dhaka"})
                </p>
                <p className="font-medium text-[#1C1917]">
                  {order.delivery_address}
                </p>
              </div>
              {order.delivery_note && (
                <div className="sm:col-span-2">
                  <p className="text-[#6B655E]">Delivery Note</p>
                  <p className="italic text-[#1C1917]">{order.delivery_note}</p>
                </div>
              )}
            </div>
          </section>

          {/* Items Table */}
          <section className="rounded-lg border border-[#E5E0D8] bg-white overflow-hidden">
            <div className="border-b border-[#E5E0D8] px-4 py-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                Ordered Items ({order.order_items.length})
              </h2>
            </div>

            <ul className="divide-y divide-[#E5E0D8]">
              {order.order_items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 p-4">
                  <div className="print:hidden h-12 w-12 shrink-0 overflow-hidden rounded border border-[#E5E0D8] bg-[#FAF9F7] p-1">
                    <Image
                      src={
                        item.image_url ||
                        "/images/products/detail-retail-box.svg"
                      }
                      alt={item.product_name_en}
                      width={48}
                      height={48}
                      unoptimized
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-bold text-[#1C1917]">
                      {item.product_name_en}
                    </p>
                    <p className="text-[11px] text-[#6B655E]">
                      {item.variant_label} • SKU: {item.sku} • Qty:{" "}
                      {item.quantity} × {formatBDT(item.unit_price, "en")}
                    </p>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-[#1C1917] tabular-nums shrink-0">
                    {formatBDT(item.line_total, "en")}
                  </p>
                </li>
              ))}
            </ul>

            <div className="border-t border-[#E5E0D8] bg-[#FAF9F7] p-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6B655E]">Subtotal</span>
                <span className="font-semibold text-[#1C1917] tabular-nums">
                  {formatBDT(order.subtotal, "en")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B655E]">Delivery Fee</span>
                <span className="font-semibold text-[#1C1917] tabular-nums">
                  {formatBDT(order.delivery_fee, "en")}
                </span>
              </div>
              {(order.discount_amount ?? 0) > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>
                    Promo Discount
                    {order.coupon_code ? ` (${order.coupon_code})` : ""}
                  </span>
                  <span className="tabular-nums">
                    -{formatBDT(order.discount_amount ?? 0, "en")}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E5E0D8] pt-1.5 text-sm font-bold text-[#1C1917]">
                <span>Grand Total</span>
                <span className="tabular-nums">
                  {formatBDT(order.total_amount, "en")}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#9E441E]">
                <span>Advance Paid</span>
                <span className="tabular-nums">
                  {formatBDT(order.advance_paid, "en")}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#1C1917]">
                <span>Cash Due on Delivery</span>
                <span className="tabular-nums">
                  {formatBDT(order.due_amount, "en")}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Payment Verification, Status Workflow & Admin Notes */}
        <div className="print:hidden space-y-5 lg:col-span-5">
          {/* Manual bKash / Nagad Verification Card */}
          <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                <ShieldCheck className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
                <span>Payment Verification</span>
              </h2>
              <span className="rounded border border-[#C2592B]/25 bg-[#F7EBE4] px-2 py-0.5 text-[10.5px] font-bold uppercase text-[#9E441E]">
                {order.payment_status.replace("_", " ")}
              </span>
            </div>

            <div className="rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3 space-y-1.5 text-xs">
              <p>
                <span className="text-[#6B655E]">Method:</span>{" "}
                <span className="font-bold uppercase text-[#1C1917]">
                  {order.payment_method}
                </span>
              </p>
              {order.mobile_wallet && (
                <p>
                  <span className="text-[#6B655E]">Wallet:</span>{" "}
                  <span className="font-bold uppercase text-[#1C1917]">
                    {order.mobile_wallet}
                  </span>
                </p>
              )}
              {order.sender_number && (
                <p>
                  <span className="text-[#6B655E]">Sender Number:</span>{" "}
                  <span className="font-bold text-[#1C1917] tabular-nums">
                    {order.sender_number}
                  </span>
                </p>
              )}
              {order.transaction_id && (
                <p>
                  <span className="text-[#6B655E]">TrxID:</span>{" "}
                  <span className="font-mono font-bold text-[#9E441E]">
                    {order.transaction_id}
                  </span>
                </p>
              )}
              <p>
                <span className="text-[#6B655E]">Advance Reported:</span>{" "}
                <span className="font-bold text-[#1C1917] tabular-nums">
                  {formatBDT(order.advance_paid, "en")}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={saving || order.payment_status === "verified"}
                onClick={() =>
                  void patchOrder(
                    { payment_status: "verified" },
                    "Advance payment marked as Verified."
                  )
                }
                className="h-9 rounded-md border border-[#C2592B] bg-[#F7EBE4] px-3 text-xs font-bold text-[#9E441E] hover:bg-[#C2592B] hover:text-white disabled:opacity-50 cursor-pointer"
              >
                Verify Advance Payment
              </button>
              <button
                type="button"
                disabled={saving || order.payment_status === "paid"}
                onClick={() =>
                  void patchOrder(
                    { payment_status: "paid" },
                    "Order marked Fully Paid (Due: ৳0)."
                  )
                }
                className="h-9 rounded-md bg-[#1C1917] px-3 text-xs font-bold text-white hover:bg-[#C2592B] disabled:opacity-50 cursor-pointer"
              >
                Mark Fully Paid
              </button>
            </div>
          </section>

          {/* Status Workflow */}
          <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
              Order Status Workflow
            </h2>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ORDER_STATUSES.map((statusKey) => {
                const active = order.order_status === statusKey;
                return (
                  <button
                    key={statusKey}
                    type="button"
                    disabled={saving || active}
                    onClick={() =>
                      void patchOrder(
                        { order_status: statusKey },
                        `Order status updated to ${statusKey}.`
                      )
                    }
                    className={`h-9 rounded-md border px-2.5 text-xs font-semibold capitalize transition-colors cursor-pointer disabled:cursor-default ${
                      active
                        ? statusKey === "cancelled"
                          ? "border-red-600 bg-red-600 text-white"
                          : "border-[#C2592B] bg-[#C2592B] text-white"
                        : "border-[#E5E0D8] bg-[#FAF9F7] text-[#1C1917] hover:border-[#C2592B]"
                    }`}
                  >
                    {statusKey}
                  </button>
                );
              })}
            </div>

            {order.stock_restored && (
              <p className="text-[11px] font-medium text-[#6B655E]">
                Variant stock was automatically restored upon cancellation.
              </p>
            )}
          </section>

          {/* Internal Admin Note */}
          <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
              Internal Admin Note
            </h2>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Courier tracking ID, rider note, or verification remarks..."
              className="w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void patchOrder(
                  { admin_note: adminNote },
                  "Internal admin note saved."
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white hover:bg-[#9E441E] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>Save Note</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
