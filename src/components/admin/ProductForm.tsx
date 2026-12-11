"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import type { BrandRecord, CategoryRecord, ProductSpec } from "@/types/store";

export interface ProductFormImage {
  url: string;
  alt: string;
  is_primary: boolean;
}

export interface ProductFormVariant {
  sku: string;
  color_name: string;
  color_name_bn: string;
  color_hex: string;
  ram: string;
  storage: string;
  region: string;
  price: number;
  regular_price: number;
  stock_qty: number;
  is_active: boolean;
}

export interface ProductFormData {
  id?: string;
  name_en: string;
  name_bn: string;
  slug: string;
  brand_slug: string;
  category_slug: string;
  condition: "brand_new" | "pre_owned";
  warranty_type: "official" | "unofficial";
  warranty_label_en: string;
  warranty_label_bn: string;
  base_price: number;
  regular_price: number;
  short_desc_en: string;
  short_desc_bn: string;
  description_en: string;
  description_bn: string;
  is_active: boolean;
  is_featured: boolean;
  is_flash_deal: boolean;
  images: ProductFormImage[];
  variants: ProductFormVariant[];
  specs: ProductSpec[];
}

interface ProductFormProps {
  mode: "create" | "edit";
  initialData?: ProductFormData;
  categories: CategoryRecord[];
  brands: BrandRecord[];
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const SPEC_GROUPS: ProductSpec["group"][] = [
  "Display",
  "Performance",
  "Camera",
  "Battery",
  "General",
];

export function ProductForm({
  mode,
  initialData,
  categories,
  brands,
}: ProductFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<ProductFormData>(
    initialData ?? {
      name_en: "",
      name_bn: "",
      slug: "",
      brand_slug: brands[0]?.slug ?? "apple",
      category_slug: categories[0]?.slug ?? "smartphones",
      condition: "brand_new",
      warranty_type: "official",
      warranty_label_en: "1 Year Official Warranty",
      warranty_label_bn: "১ বছর অফিশিয়াল ওয়ারেন্টি",
      base_price: 0,
      regular_price: 0,
      short_desc_en: "",
      short_desc_bn: "",
      description_en: "",
      description_bn: "",
      is_active: true,
      is_featured: false,
      is_flash_deal: false,
      images: [],
      variants: [
        {
          sku: "",
          color_name: "Black",
          color_name_bn: "কালো",
          color_hex: "#1C1917",
          ram: "8GB",
          storage: "256GB",
          region: "Global",
          price: 0,
          regular_price: 0,
          stock_qty: 5,
          is_active: true,
        },
      ],
      specs: [
        {
          group: "Display",
          label_en: "Display",
          label_bn: "ডিসপ্লে",
          value_en: "",
          value_bn: "",
        },
      ],
    }
  );

  const [slugEditedManually, setSlugEditedManually] = useState(mode === "edit");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setUploadingImage(true);

    try {
      const uploaded: ProductFormImage[] = [];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "products");
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || `Failed to upload ${file.name}`);
        }
        uploaded.push({
          url: data.url,
          alt: form.name_en || file.name,
          is_primary: form.images.length === 0 && uploaded.length === 0,
        });
      }

      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploaded],
      }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to upload image."
      );
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveImage = async (index: number) => {
    const target = form.images[index];
    if (!target) return;

    await fetch("/api/admin/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: target.url }),
    }).catch(() => {});

    setForm((prev) => {
      const next = prev.images.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((img) => img.is_primary)) {
        next[0] = { ...next[0], is_primary: true };
      }
      return { ...prev, images: next };
    });
  };

  const setPrimaryImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) => ({
        ...img,
        is_primary: i === index,
      })),
    }));
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= form.images.length) return;
    setForm((prev) => {
      const copy = [...prev.images];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return { ...prev, images: copy };
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;

    setErrorMsg(null);
    if (!form.name_en.trim() || !form.slug.trim()) {
      setErrorMsg("Product English name and URL slug are required.");
      return;
    }

    setSaving(true);
    try {
      const endpoint =
        mode === "edit" && form.id
          ? `/api/admin/products/${form.id}`
          : "/api/admin/products";
      const method = mode === "edit" ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to save product.");
      }

      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save product."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B655E] hover:text-[#C2592B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Products</span>
          </Link>
          <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[#1C1917]">
            {mode === "edit" ? "Edit Product" : "Add New Product"}
          </h1>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-[#C2592B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#9E441E] disabled:opacity-60 cursor-pointer"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{saving ? "Saving..." : mode === "edit" ? "Save Changes" : "Publish Product"}</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* 1. Basic Info */}
      <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-6 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#1C1917]">
          1. Basic Information
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Product Name (English) *
            </label>
            <input
              type="text"
              required
              value={form.name_en}
              onChange={(e) => {
                const nextName = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name_en: nextName,
                  slug: slugEditedManually ? prev.slug : slugify(nextName),
                }));
              }}
              placeholder="iPhone 16 Pro Max"
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Product Name (Bangla)
            </label>
            <input
              type="text"
              value={form.name_bn}
              onChange={(e) => setForm({ ...form, name_bn: e.target.value })}
              placeholder="আইফোন ১৬ প্রো ম্যাক্স"
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              URL Slug *
            </label>
            <input
              type="text"
              required
              value={form.slug}
              onChange={(e) => {
                setSlugEditedManually(true);
                setForm({ ...form, slug: slugify(e.target.value) });
              }}
              placeholder="iphone-16-pro-max"
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 font-mono text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917]">
                Category *
              </label>
              <select
                value={form.category_slug}
                onChange={(e) =>
                  setForm({ ...form, category_slug: e.target.value })
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917] focus:border-[#C2592B] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name_en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917]">
                Brand *
              </label>
              <select
                value={form.brand_slug}
                onChange={(e) =>
                  setForm({ ...form, brand_slug: e.target.value })
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917] focus:border-[#C2592B] focus:outline-none"
              >
                {brands.map((brand) => (
                  <option key={brand.slug} value={brand.slug}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917]">
                Condition
              </label>
              <select
                value={form.condition}
                onChange={(e) =>
                  setForm({
                    ...form,
                    condition: e.target.value as "brand_new" | "pre_owned",
                  })
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917] focus:border-[#C2592B] focus:outline-none"
              >
                <option value="brand_new">Brand New</option>
                <option value="pre_owned">Pre-Owned</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917]">
                Warranty Type
              </label>
              <select
                value={form.warranty_type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    warranty_type: e.target.value as "official" | "unofficial",
                  })
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917] focus:border-[#C2592B] focus:outline-none"
              >
                <option value="official">Official</option>
                <option value="unofficial">Unofficial (10D Replace)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917]">
                Offer Price (BDT) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.base_price}
                onChange={(e) =>
                  setForm({ ...form, base_price: Number(e.target.value) })
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm font-bold text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917]">
                Regular Price (BDT)
              </label>
              <input
                type="number"
                min={0}
                value={form.regular_price}
                onChange={(e) =>
                  setForm({ ...form, regular_price: Number(e.target.value) })
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Warranty Label (EN)
            </label>
            <input
              type="text"
              value={form.warranty_label_en}
              onChange={(e) =>
                setForm({ ...form, warranty_label_en: e.target.value })
              }
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Warranty Label (BN)
            </label>
            <input
              type="text"
              value={form.warranty_label_bn}
              onChange={(e) =>
                setForm({ ...form, warranty_label_bn: e.target.value })
              }
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Short Highlight (EN)
            </label>
            <input
              type="text"
              value={form.short_desc_en}
              onChange={(e) =>
                setForm({ ...form, short_desc_en: e.target.value })
              }
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Short Highlight (BN)
            </label>
            <input
              type="text"
              value={form.short_desc_bn}
              onChange={(e) =>
                setForm({ ...form, short_desc_bn: e.target.value })
              }
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Description (EN)
            </label>
            <textarea
              rows={3}
              value={form.description_en}
              onChange={(e) =>
                setForm({ ...form, description_en: e.target.value })
              }
              className="mt-1.5 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Description (BN)
            </label>
            <textarea
              rows={3}
              value={form.description_bn}
              onChange={(e) =>
                setForm({ ...form, description_bn: e.target.value })
              }
              className="mt-1.5 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Status Toggles */}
        <div className="flex flex-wrap gap-4 border-t border-[#E5E0D8] pt-4">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm({ ...form, is_active: e.target.checked })
              }
              className="h-4 w-4 accent-[#C2592B]"
            />
            <span>Active (Visible on Storefront)</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) =>
                setForm({ ...form, is_featured: e.target.checked })
              }
              className="h-4 w-4 accent-[#C2592B]"
            />
            <span>Featured Product</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_flash_deal}
              onChange={(e) =>
                setForm({ ...form, is_flash_deal: e.target.checked })
              }
              className="h-4 w-4 accent-[#C2592B]"
            />
            <span>Include in Flash Deals</span>
          </label>
        </div>
      </section>

      {/* 2. Multi-Photo Manager */}
      <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#1C1917]">
              2. Product Photos ({form.images.length})
            </h2>
            <p className="text-xs text-[#6B655E]">
              Upload JPG, PNG, or WEBP (max 5MB) to Supabase Storage.
            </p>
          </div>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleUploadFiles(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
            isDragging
              ? "border-[#C2592B] bg-[#F7EBE4]/40"
              : "border-[#E5E0D8] bg-[#FAF9F7]"
          }`}
        >
          <ImagePlus className="h-6 w-6 text-[#C2592B]" aria-hidden="true" />
          <p className="mt-2 text-xs font-semibold text-[#1C1917]">
            Drag & drop product photos here, or click to select
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void handleUploadFiles(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingImage}
            onClick={() => fileInputRef.current?.click()}
            className="mt-3 inline-flex h-9 items-center gap-2 rounded-md border border-[#E5E0D8] bg-white px-4 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
          >
            {uploadingImage && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>{uploadingImage ? "Uploading..." : "Choose Images"}</span>
          </button>
        </div>

        {/* Thumbnail Grid */}
        {form.images.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {form.images.map((img, idx) => (
              <div
                key={`${img.url}-${idx}`}
                className={`rounded-lg border p-2 bg-[#FAF9F7] space-y-2 ${
                  img.is_primary ? "border-[#C2592B]" : "border-[#E5E0D8]"
                }`}
              >
                <div className="relative aspect-square overflow-hidden rounded bg-white border border-[#E5E0D8]/70">
                  <Image
                    src={img.url}
                    alt={img.alt || "Product photo"}
                    fill
                    unoptimized
                    className="object-contain p-1.5"
                  />
                  {img.is_primary && (
                    <span className="absolute left-1.5 top-1.5 rounded bg-[#C2592B] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                      Primary
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => moveImage(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move left"
                    className="rounded border border-[#E5E0D8] bg-white p-1 text-[#1C1917] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrimaryImage(idx)}
                    title="Set as Primary"
                    aria-label="Set as Primary"
                    className={`rounded border p-1 cursor-pointer ${
                      img.is_primary
                        ? "border-[#C2592B] bg-[#F7EBE4] text-[#9E441E]"
                        : "border-[#E5E0D8] bg-white text-[#6B655E]"
                    }`}
                  >
                    <Star className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, 1)}
                    disabled={idx === form.images.length - 1}
                    aria-label="Move right"
                    className="rounded border border-[#E5E0D8] bg-white p-1 text-[#1C1917] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemoveImage(idx)}
                    aria-label="Remove photo"
                    className="rounded border border-[#E5E0D8] bg-white p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Dynamic Variant Editor */}
      <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#1C1917]">
            3. Variants & Stock ({form.variants.length})
          </h2>
          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                variants: [
                  ...prev.variants,
                  {
                    sku: "",
                    color_name: "",
                    color_name_bn: "",
                    color_hex: "#1C1917",
                    ram: "8GB",
                    storage: "256GB",
                    region: "Global",
                    price: prev.base_price,
                    regular_price: prev.regular_price,
                    stock_qty: 5,
                    is_active: true,
                  },
                ],
              }))
            }
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
            <span>Add Variant</span>
          </button>
        </div>

        <div className="space-y-3">
          {form.variants.map((variant, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-3.5 space-y-3"
            >
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B655E]">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={variant.sku}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...variant, sku: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="MG-SKU-01"
                    className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 font-mono text-xs text-[#1C1917]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B655E]">
                    Color Name
                  </label>
                  <input
                    type="text"
                    value={variant.color_name}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...variant, color_name: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="Titanium Gray"
                    className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs text-[#1C1917]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B655E]">
                    Color Hex
                  </label>
                  <div className="mt-1 flex h-9 items-center gap-1.5 rounded border border-[#E5E0D8] bg-white px-2">
                    <input
                      type="color"
                      value={variant.color_hex || "#1C1917"}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...variant, color_hex: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="h-6 w-6 cursor-pointer border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={variant.color_hex}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...variant, color_hex: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="w-full font-mono text-[11px] text-[#1C1917] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B655E]">
                    RAM
                  </label>
                  <input
                    type="text"
                    value={variant.ram}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...variant, ram: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="12GB"
                    className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs text-[#1C1917]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B655E]">
                    Storage
                  </label>
                  <input
                    type="text"
                    value={variant.storage}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...variant, storage: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="256GB"
                    className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs text-[#1C1917]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B655E]">
                    Region
                  </label>
                  <input
                    type="text"
                    value={variant.region}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...variant, region: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="Official BD"
                    className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs text-[#1C1917]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B655E]">
                    Offer Price (BDT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={variant.price}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...variant, price: Number(e.target.value) };
                      setForm({ ...form, variants: next });
                    }}
                    className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs font-bold text-[#1C1917] tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B655E]">
                    Regular Price (BDT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={variant.regular_price}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = {
                        ...variant,
                        regular_price: Number(e.target.value),
                      };
                      setForm({ ...form, variants: next });
                    }}
                    className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs text-[#1C1917] tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B655E]">
                    Stock Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={variant.stock_qty}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = {
                        ...variant,
                        stock_qty: Number(e.target.value),
                      };
                      setForm({ ...form, variants: next });
                    }}
                    className="mt-1 h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs font-bold text-[#1C1917] tabular-nums"
                  />
                </div>

                <div className="flex items-end justify-between gap-2 pb-1">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={variant.is_active}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = {
                          ...variant,
                          is_active: e.target.checked,
                        };
                        setForm({ ...form, variants: next });
                      }}
                      className="h-4 w-4 accent-[#C2592B]"
                    />
                    <span>Active</span>
                  </label>

                  {form.variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label="Delete variant"
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Dynamic Specifications Editor */}
      <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#1C1917]">
            4. Technical Specifications ({form.specs.length})
          </h2>
          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                specs: [
                  ...prev.specs,
                  {
                    group: "General",
                    label_en: "",
                    label_bn: "",
                    value_en: "",
                    value_bn: "",
                  },
                ],
              }))
            }
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
            <span>Add Spec Row</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {form.specs.map((spec, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-2 rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-3 sm:grid-cols-12 sm:items-center"
            >
              <select
                value={spec.group}
                onChange={(e) => {
                  const next = [...form.specs];
                  next[idx] = {
                    ...spec,
                    group: e.target.value as ProductSpec["group"],
                  };
                  setForm({ ...form, specs: next });
                }}
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs font-semibold text-[#1C1917] sm:col-span-2"
              >
                {SPEC_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={spec.label_en}
                onChange={(e) => {
                  const next = [...form.specs];
                  next[idx] = { ...spec, label_en: e.target.value };
                  setForm({ ...form, specs: next });
                }}
                placeholder="Label EN (e.g., Chipset)"
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs text-[#1C1917] sm:col-span-2"
              />

              <input
                type="text"
                value={spec.label_bn}
                onChange={(e) => {
                  const next = [...form.specs];
                  next[idx] = { ...spec, label_bn: e.target.value };
                  setForm({ ...form, specs: next });
                }}
                placeholder="Label BN"
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs text-[#1C1917] sm:col-span-2"
              />

              <input
                type="text"
                value={spec.value_en}
                onChange={(e) => {
                  const next = [...form.specs];
                  next[idx] = { ...spec, value_en: e.target.value };
                  setForm({ ...form, specs: next });
                }}
                placeholder="Value EN"
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs text-[#1C1917] sm:col-span-3"
              />

              <input
                type="text"
                value={spec.value_bn}
                onChange={(e) => {
                  const next = [...form.specs];
                  next[idx] = { ...spec, value_bn: e.target.value };
                  setForm({ ...form, specs: next });
                }}
                placeholder="Value BN"
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs text-[#1C1917] sm:col-span-2"
              />

              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    specs: prev.specs.filter((_, i) => i !== idx),
                  }))
                }
                aria-label="Remove spec row"
                className="inline-flex h-9 items-center justify-center rounded border border-[#E5E0D8] bg-white text-red-600 hover:bg-red-50 sm:col-span-1 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end gap-3 pt-2">
        <Link
          href="/admin/products"
          className="inline-flex h-10 items-center rounded-md border border-[#E5E0D8] bg-white px-4 text-xs font-semibold text-[#1C1917]"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-[#C2592B] px-6 text-sm font-semibold text-white hover:bg-[#9E441E] disabled:opacity-60 cursor-pointer"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{saving ? "Saving..." : mode === "edit" ? "Save Changes" : "Publish Product"}</span>
        </button>
      </div>
    </form>
  );
}
