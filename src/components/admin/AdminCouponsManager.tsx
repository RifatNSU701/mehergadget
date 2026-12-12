"use client";

import React, { useState } from "react";
import { Edit2, Loader2, Plus, TicketPercent, Trash2, X } from "lucide-react";
import { formatBDT } from "@/lib/i18n";
import type { CouponDiscountType, CouponRecord } from "@/types/store";

interface AdminCouponsManagerProps {
  initialCoupons: CouponRecord[];
}

export function AdminCouponsManager({
  initialCoupons,
}: AdminCouponsManagerProps) {
  const [coupons, setCoupons] = useState<CouponRecord[]>(initialCoupons);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<CouponDiscountType>("fixed");
  const [discountValue, setDiscountValue] = useState("500");
  const [minOrderAmount, setMinOrderAmount] = useState("5000");
  const [maxDiscountAmount, setMaxDiscountAmount] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setCode("");
    setDiscountType("fixed");
    setDiscountValue("500");
    setMinOrderAmount("5000");
    setMaxDiscountAmount("");
    setUsageLimit("");
    setExpiresAt("");
    setIsActive(true);
  };

  const startEdit = (coupon: CouponRecord) => {
    setEditingId(coupon.id);
    setCode(coupon.code);
    setDiscountType(coupon.discount_type);
    setDiscountValue(String(coupon.discount_value));
    setMinOrderAmount(String(coupon.min_order_amount));
    setMaxDiscountAmount(
      coupon.max_discount_amount ? String(coupon.max_discount_amount) : ""
    );
    setUsageLimit(coupon.usage_limit ? String(coupon.usage_limit) : "");
    setExpiresAt(
      coupon.expires_at
        ? new Date(coupon.expires_at).toISOString().slice(0, 16)
        : ""
    );
    setIsActive(coupon.is_active);
    setErrorMsg(null);
    setNoticeMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);
    setNoticeMsg(null);

    const payload = {
      code: code.trim().toUpperCase(),
      discount_type: discountType,
      discount_value: Number(discountValue) || 0,
      min_order_amount: Number(minOrderAmount) || 0,
      max_discount_amount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
      usage_limit: usageLimit ? Number(usageLimit) : null,
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
      is_active: isActive,
    };

    try {
      const res = await fetch(
        editingId ? `/api/admin/coupons/${editingId}` : "/api/admin/coupons",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as {
        coupon?: CouponRecord;
        error?: string;
      };
      if (!res.ok || !data.coupon) {
        throw new Error(data.error || "Could not save coupon.");
      }

      if (editingId) {
        setCoupons((prev) =>
          prev.map((c) => (c.id === editingId ? data.coupon! : c))
        );
        setNoticeMsg(`Updated coupon ${data.coupon.code}.`);
      } else {
        setCoupons((prev) => [data.coupon!, ...prev]);
        setNoticeMsg(`Created coupon ${data.coupon.code}.`);
      }
      resetForm();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not save coupon."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (coupon: CouponRecord) => {
    try {
      const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !coupon.is_active }),
      });
      const data = (await res.json()) as { coupon?: CouponRecord };
      if (res.ok && data.coupon) {
        setCoupons((prev) =>
          prev.map((c) => (c.id === coupon.id ? data.coupon! : c))
        );
      }
    } catch {
      // Ignore toggle errors
    }
  };

  const handleDelete = async (coupon: CouponRecord) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCoupons((prev) => prev.filter((c) => c.id !== coupon.id));
        if (editingId === coupon.id) resetForm();
      }
    } catch {
      // Ignore delete error
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E0D8] pb-4">
        <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
          Promo & Coupon Codes
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#6B655E]">
          Create fixed-BDT or percentage checkout coupons with minimum spend, caps, and expiry limits.
        </p>
      </div>

      {/* Create / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#E5E0D8] pb-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#1C1917]">
            <TicketPercent className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
            <span>{editingId ? "Edit Coupon" : "Create New Coupon"}</span>
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}
        {noticeMsg && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            {noticeMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Coupon Code *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="MEHER500"
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-bold uppercase text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Discount Type *
            </label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as CouponDiscountType)
              }
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            >
              <option value="fixed">Fixed BDT (৳)</option>
              <option value="percent">Percentage (%)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Discount Value ({discountType === "percent" ? "%" : "৳"}) *
            </label>
            <input
              type="number"
              required
              min={1}
              max={discountType === "percent" ? 100 : undefined}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Min Order Amount (৳)
            </label>
            <input
              type="number"
              min={0}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Max Discount Cap (৳, optional)
            </label>
            <input
              type="number"
              min={1}
              value={maxDiscountAmount}
              onChange={(e) => setMaxDiscountAmount(e.target.value)}
              placeholder="No cap"
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Usage Limit (optional)
            </label>
            <input
              type="number"
              min={1}
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="Unlimited"
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Expires At (optional)
            </label>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <label className="flex min-h-[42px] w-full items-center gap-2 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#C2592B] cursor-pointer"
              />
              <span>Active</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E] disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{editingId ? "Update Coupon" : "Create Coupon"}</span>
          </button>
        </div>
      </form>

      {/* Coupons List */}
      <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        <div className="border-b border-[#E5E0D8] px-4 py-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
            All Coupons ({coupons.length})
          </h2>
        </div>

        {coupons.length === 0 ? (
          <p className="p-8 text-center text-xs text-[#6B655E]">
            No coupons created yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E0D8] bg-[#FAF9F7] text-[11px] font-bold uppercase text-[#6B655E]">
                <tr>
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Discount</th>
                  <th className="px-4 py-2.5">Min Order</th>
                  <th className="px-4 py-2.5">Usage</th>
                  <th className="px-4 py-2.5">Expiry</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]">
                {coupons.map((coupon) => (
                  <tr key={coupon.id} className="hover:bg-[#FAF9F7]">
                    <td className="px-4 py-3 font-mono font-bold text-[#1C1917]">
                      {coupon.code}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#9E441E]">
                      {coupon.discount_type === "percent"
                        ? `${coupon.discount_value}%`
                        : formatBDT(coupon.discount_value, "en")}
                      {coupon.max_discount_amount
                        ? ` (max ${formatBDT(coupon.max_discount_amount, "en")})`
                        : ""}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#6B655E]">
                      {formatBDT(coupon.min_order_amount, "en")}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#1C1917]">
                      {coupon.used_count} /{" "}
                      {coupon.usage_limit ?? "∞"}
                    </td>
                    <td className="px-4 py-3 text-[#6B655E]">
                      {coupon.expires_at
                        ? new Date(coupon.expires_at).toLocaleDateString()
                        : "No expiry"}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(coupon)}
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                          coupon.is_active
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border border-stone-200 bg-stone-100 text-stone-600"
                        }`}
                      >
                        {coupon.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(coupon)}
                          aria-label={`Edit ${coupon.code}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] bg-white text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(coupon)}
                          aria-label={`Delete ${coupon.code}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] bg-white text-red-600 hover:border-red-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
