"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import type { StoreSettings } from "@/types/store";

export function AdminSettingsForm({
  initialSettings,
}: {
  initialSettings: StoreSettings;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    store_name: initialSettings.store_name,
    tagline_en: initialSettings.tagline_en,
    tagline_bn: initialSettings.tagline_bn,
    hotline: initialSettings.hotline,
    whatsapp_number: initialSettings.whatsapp_number,
    email: initialSettings.support_email,
    showroom_address_en: initialSettings.showroom_address_en,
    showroom_address_bn: initialSettings.showroom_address_bn,
    delivery_inside_dhaka: initialSettings.dhaka_delivery_fee,
    delivery_outside_dhaka: initialSettings.nationwide_delivery_fee,
    bkash_number: initialSettings.bkash_number,
    bkash_type: initialSettings.bkash_account_type,
    nagad_number: initialSettings.nagad_number,
    nagad_type: initialSettings.nagad_account_type,
  });

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setSavedNotice(null);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to update settings.");
      }

      setSavedNotice(
        "Store settings updated. Storefront header, footer, and checkout now use the new values."
      );
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save store settings."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
            Store Settings
          </h1>
          <p className="text-xs text-[#6B655E]">
            Live delivery charges, bKash/Nagad numbers, hotline, and showroom details.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-[#C2592B] px-5 text-sm font-semibold text-white hover:bg-[#9E441E] disabled:opacity-60 cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{saving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-4 py-3 text-xs font-semibold text-[#9E441E]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Brand & Contact */}
      <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-6 space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
          Brand, Hotline & Showroom
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Store Name
            </label>
            <input
              type="text"
              value={form.store_name}
              onChange={(e) => setForm({ ...form, store_name: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Support Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Tagline (EN)
            </label>
            <input
              type="text"
              value={form.tagline_en}
              onChange={(e) => setForm({ ...form, tagline_en: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Tagline (BN)
            </label>
            <input
              type="text"
              value={form.tagline_bn}
              onChange={(e) => setForm({ ...form, tagline_bn: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Hotline Number
            </label>
            <input
              type="text"
              value={form.hotline}
              onChange={(e) => setForm({ ...form, hotline: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              WhatsApp Number (with 880)
            </label>
            <input
              type="text"
              value={form.whatsapp_number}
              onChange={(e) =>
                setForm({ ...form, whatsapp_number: e.target.value })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Showroom Address (EN)
            </label>
            <input
              type="text"
              value={form.showroom_address_en}
              onChange={(e) =>
                setForm({ ...form, showroom_address_en: e.target.value })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Showroom Address (BN)
            </label>
            <input
              type="text"
              value={form.showroom_address_bn}
              onChange={(e) =>
                setForm({ ...form, showroom_address_bn: e.target.value })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs"
            />
          </div>
        </div>
      </section>

      {/* Delivery Fees & Wallets */}
      <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-6 space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
          Delivery Charges & Mobile Wallets
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Inside Dhaka Delivery Fee (BDT)
            </label>
            <input
              type="number"
              min={0}
              value={form.delivery_inside_dhaka}
              onChange={(e) =>
                setForm({
                  ...form,
                  delivery_inside_dhaka: Number(e.target.value),
                })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm font-bold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Outside Dhaka Delivery Fee (BDT)
            </label>
            <input
              type="number"
              min={0}
              value={form.delivery_outside_dhaka}
              onChange={(e) =>
                setForm({
                  ...form,
                  delivery_outside_dhaka: Number(e.target.value),
                })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm font-bold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              bKash Number
            </label>
            <input
              type="text"
              value={form.bkash_number}
              onChange={(e) =>
                setForm({ ...form, bkash_number: e.target.value })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm font-bold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              bKash Account Type
            </label>
            <input
              type="text"
              value={form.bkash_type}
              onChange={(e) => setForm({ ...form, bkash_type: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Nagad Number
            </label>
            <input
              type="text"
              value={form.nagad_number}
              onChange={(e) =>
                setForm({ ...form, nagad_number: e.target.value })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm font-bold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Nagad Account Type
            </label>
            <input
              type="text"
              value={form.nagad_type}
              onChange={(e) => setForm({ ...form, nagad_type: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs"
            />
          </div>
        </div>
      </section>
    </form>
  );
}
