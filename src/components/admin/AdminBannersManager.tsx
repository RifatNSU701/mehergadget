"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import type { HeroBannerRecord } from "@/types/store";

const EMPTY_BANNER: HeroBannerRecord = {
  id: "",
  slot: "hero_slide",
  title_en: "",
  title_bn: "",
  subtitle_en: "",
  subtitle_bn: "",
  badge_en: "",
  badge_bn: "",
  price_label_en: "",
  price_label_bn: "",
  cta_label_en: "Shop Now",
  cta_label_bn: "এখনই কিনুন",
  cta_href: "/shop",
  image_url: "",
  sort_order: 1,
  is_active: true,
};

export function AdminBannersManager({
  initialBanners,
}: {
  initialBanners: HeroBannerRecord[];
}) {
  const router = useRouter();
  const [banners, setBanners] = useState(initialBanners);
  const [editing, setEditing] = useState<HeroBannerRecord | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "banners");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Banner upload failed.");
      }
      setEditing((prev) => (prev ? { ...prev, image_url: data.url! } : prev));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const data = (await res.json()) as {
        banner?: HeroBannerRecord;
        error?: string;
      };
      if (!res.ok || !data.banner) {
        throw new Error(data.error || "Failed to save banner.");
      }

      setBanners((prev) => {
        const exists = prev.some((b) => b.id === data.banner!.id);
        const next = exists
          ? prev.map((b) => (b.id === data.banner!.id ? data.banner! : b))
          : [...prev, data.banner!];
        return next.sort((a, b) => a.sort_order - b.sort_order);
      });
      setEditing(null);
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save banner.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/banners?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setBanners((prev) => prev.filter((b) => b.id !== id));
      router.refresh();
    }
  };

  const handleToggleActive = async (banner: HeroBannerRecord) => {
    const res = await fetch("/api/admin/banners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...banner, is_active: !banner.is_active }),
    });
    if (res.ok) {
      const data = (await res.json()) as { banner: HeroBannerRecord };
      setBanners((prev) =>
        prev.map((b) => (b.id === banner.id ? data.banner : b))
      );
      router.refresh();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
            Hero Banners & Promos ({banners.length})
          </h1>
          <p className="text-xs text-[#6B655E]">
            Manage homepage hero carousel slides and side promo cards.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setEditing({
              ...EMPTY_BANNER,
              sort_order: banners.length + 1,
            })
          }
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white hover:bg-[#9E441E] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Banner</span>
        </button>
      </div>

      {/* Banners List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {banners.map((banner) => (
          <div
            key={banner.id}
            className="flex flex-col justify-between rounded-lg border border-[#E5E0D8] bg-white p-4 space-y-3"
          >
            <div className="flex gap-3">
              <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded border border-[#E5E0D8] bg-[#1C1917]">
                <Image
                  src={banner.image_url}
                  alt={banner.title_en}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-[#FAF9F7] border border-[#E5E0D8] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#6B655E]">
                    {banner.slot}
                  </span>
                  <span className="text-[10.5px] font-semibold text-[#6B655E]">
                    Order #{banner.sort_order}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-bold text-[#1C1917]">
                  {banner.title_en}
                </p>
                <p className="truncate text-xs text-[#6B655E]">
                  {banner.subtitle_en}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#E5E0D8] pt-3">
              <button
                type="button"
                onClick={() => void handleToggleActive(banner)}
                className={`rounded border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  banner.is_active
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E]"
                }`}
              >
                {banner.is_active ? "Active" : "Hidden"}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(banner)}
                  className="h-8 rounded border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(banner.id)}
                  aria-label="Delete banner"
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Banner Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/55 p-4"
        >
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-[#E5E0D8] bg-white p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-[#1C1917]">
              {editing.id ? "Edit Banner" : "Create Banner"}
            </h2>

            {errorMsg && (
              <p className="rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                {errorMsg}
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Slot
                </label>
                <select
                  value={editing.slot}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      slot: e.target.value as HeroBannerRecord["slot"],
                    })
                  }
                  className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold"
                >
                  <option value="hero_slide">Hero Slide</option>
                  <option value="promo_top">Promo Top</option>
                  <option value="promo_bottom">Promo Bottom</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Sort Order
                </label>
                <input
                  type="number"
                  min={1}
                  value={editing.sort_order}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      sort_order: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Title (EN) *
                </label>
                <input
                  type="text"
                  required
                  value={editing.title_en}
                  onChange={(e) =>
                    setEditing({ ...editing, title_en: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Title (BN)
                </label>
                <input
                  type="text"
                  value={editing.title_bn}
                  onChange={(e) =>
                    setEditing({ ...editing, title_bn: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Subtitle (EN)
                </label>
                <input
                  type="text"
                  value={editing.subtitle_en}
                  onChange={(e) =>
                    setEditing({ ...editing, subtitle_en: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Subtitle (BN)
                </label>
                <input
                  type="text"
                  value={editing.subtitle_bn}
                  onChange={(e) =>
                    setEditing({ ...editing, subtitle_bn: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Badge (EN)
                </label>
                <input
                  type="text"
                  value={editing.badge_en}
                  onChange={(e) =>
                    setEditing({ ...editing, badge_en: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Badge (BN)
                </label>
                <input
                  type="text"
                  value={editing.badge_bn}
                  onChange={(e) =>
                    setEditing({ ...editing, badge_bn: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Starting Price (BDT number)
                </label>
                <input
                  type="text"
                  value={editing.price_label_en}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      price_label_en: e.target.value,
                      price_label_bn: e.target.value,
                    })
                  }
                  placeholder="162000"
                  className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Target Link (cta_href)
                </label>
                <input
                  type="text"
                  value={editing.cta_href}
                  onChange={(e) =>
                    setEditing({ ...editing, cta_href: e.target.value })
                  }
                  placeholder="/product/iphone-16-pro-max"
                  className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Banner Image URL or Upload *
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    required
                    value={editing.image_url}
                    onChange={(e) =>
                      setEditing({ ...editing, image_url: e.target.value })
                    }
                    placeholder="https://... or /images/hero/..."
                    className="h-9 flex-1 rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs"
                  />
                  <label className="inline-flex h-9 items-center gap-1.5 rounded border border-[#E5E0D8] bg-white px-3 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B] cursor-pointer">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5 text-[#C2592B]" />
                    )}
                    <span>{uploading ? "Uploading..." : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handleImageUpload(e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E5E0D8] pt-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-9 rounded border border-[#E5E0D8] bg-white px-4 text-xs font-semibold text-[#1C1917] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 rounded bg-[#C2592B] px-5 text-xs font-semibold text-white hover:bg-[#9E441E] disabled:opacity-60 cursor-pointer"
              >
                {saving ? "Saving..." : "Save Banner"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
