"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import type { BrandRecord, CategoryRecord } from "@/types/store";

export function AdminCatalogManager({
  initialCategories,
  initialBrands,
}: {
  initialCategories: CategoryRecord[];
  initialBrands: BrandRecord[];
}) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [brands, setBrands] = useState(initialBrands);

  const [catForm, setCatForm] = useState<CategoryRecord>({
    slug: "",
    name_en: "",
    name_bn: "",
    subtitle_en: "",
    subtitle_bn: "",
    image_url: "",
    sort_order: initialCategories.length + 1,
    is_active: true,
  });

  const [brandForm, setBrandForm] = useState<BrandRecord>({
    slug: "",
    name: "",
    logo_url: "",
    tagline_en: "",
    tagline_bn: "",
    sort_order: initialBrands.length + 1,
    is_active: true,
  });

  const [savingCat, setSavingCat] = useState(false);
  const [savingBrand, setSavingBrand] = useState(false);
  const [uploadingFor, setUploadingFor] = useState<"cat" | "brand" | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const uploadLogo = async (target: "cat" | "brand", file?: File) => {
    if (!file) return;
    setUploadingFor(target);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "catalog");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
      if (target === "cat") {
        setCatForm((p) => ({ ...p, image_url: data.url }));
      } else {
        setBrandForm((p) => ({ ...p, logo_url: data.url }));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingFor(null);
    }
  };

  const handleSaveCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingCat(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(catForm),
      });
      const data = (await res.json()) as {
        category?: CategoryRecord;
        error?: string;
      };
      if (!res.ok || !data.category) {
        throw new Error(data.error || "Failed to save category.");
      }

      setCategories((prev) => {
        const exists = prev.some((c) => c.id === data.category!.id || c.slug === data.category!.slug);
        return exists
          ? prev.map((c) =>
              c.id === data.category!.id || c.slug === data.category!.slug
                ? data.category!
                : c
            )
          : [...prev, data.category!];
      });
      setCatForm({
        slug: "",
        name_en: "",
        name_bn: "",
        subtitle_en: "",
        subtitle_bn: "",
        image_url: "",
        sort_order: categories.length + 2,
        is_active: true,
      });
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save category.");
    } finally {
      setSavingCat(false);
    }
  };

  const handleSaveBrand = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingBrand(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(brandForm),
      });
      const data = (await res.json()) as {
        brand?: BrandRecord;
        error?: string;
      };
      if (!res.ok || !data.brand) {
        throw new Error(data.error || "Failed to save brand.");
      }

      setBrands((prev) => {
        const exists = prev.some((b) => b.id === data.brand!.id || b.slug === data.brand!.slug);
        return exists
          ? prev.map((b) =>
              b.id === data.brand!.id || b.slug === data.brand!.slug
                ? data.brand!
                : b
            )
          : [...prev, data.brand!];
      });
      setBrandForm({
        slug: "",
        name: "",
        logo_url: "",
        tagline_en: "",
        tagline_bn: "",
        sort_order: brands.length + 2,
        is_active: true,
      });
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save brand.");
    } finally {
      setSavingBrand(false);
    }
  };

  const deleteCategory = async (id?: string) => {
    if (!id) return;
    const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      router.refresh();
    }
  };

  const deleteBrand = async (id?: string) => {
    if (!id) return;
    const res = await fetch(`/api/admin/brands?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setBrands((prev) => prev.filter((b) => b.id !== id));
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E0D8] pb-4">
        <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
          Categories & Brands Manager
        </h1>
        <p className="text-xs text-[#6B655E]">
          Add, edit, or toggle active storefront categories and brand filters.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Categories Column */}
        <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#1C1917]">
            Categories ({categories.length})
          </h2>

          <form
            onSubmit={handleSaveCategory}
            className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-3.5 space-y-3"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                value={catForm.name_en}
                onChange={(e) =>
                  setCatForm({ ...catForm, name_en: e.target.value })
                }
                placeholder="Name EN (e.g., Tablets)"
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs"
              />
              <input
                type="text"
                value={catForm.name_bn}
                onChange={(e) =>
                  setCatForm({ ...catForm, name_bn: e.target.value })
                }
                placeholder="Name BN (e.g., ট্যাবলেট)"
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs"
              />
              <input
                type="text"
                value={catForm.slug}
                onChange={(e) =>
                  setCatForm({ ...catForm, slug: e.target.value })
                }
                placeholder="Slug (auto if blank)"
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 font-mono text-xs"
              />
              <label className="inline-flex h-9 items-center justify-center gap-1.5 rounded border border-[#E5E0D8] bg-white px-3 text-xs font-semibold text-[#1C1917] cursor-pointer">
                {uploadingFor === "cat" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5 text-[#C2592B]" />
                )}
                <span>{catForm.image_url ? "Image Uploaded" : "Upload Icon"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void uploadLogo("cat", e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={savingCat}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white hover:bg-[#9E441E] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{catForm.id ? "Update Category" : "Add Category"}</span>
            </button>
          </form>

          <ul className="divide-y divide-[#E5E0D8] rounded-lg border border-[#E5E0D8]">
            {categories.map((cat) => (
              <li
                key={cat.id ?? cat.slug}
                className="flex items-center justify-between gap-2 p-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#1C1917]">
                    {cat.name_en} ({cat.name_bn})
                  </p>
                  <p className="font-mono text-[11px] text-[#6B655E]">
                    /{cat.slug}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCatForm(cat)}
                    className="rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 py-1 text-[11px] font-semibold text-[#1C1917] cursor-pointer"
                  >
                    Edit
                  </button>
                  {cat.id && (
                    <button
                      type="button"
                      onClick={() => void deleteCategory(cat.id)}
                      aria-label={`Delete ${cat.name_en}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E5E0D8] text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Brands Column */}
        <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#1C1917]">
            Brands ({brands.length})
          </h2>

          <form
            onSubmit={handleSaveBrand}
            className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-3.5 space-y-3"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                value={brandForm.name}
                onChange={(e) =>
                  setBrandForm({ ...brandForm, name: e.target.value })
                }
                placeholder="Brand Name (e.g., Apple)"
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs"
              />
              <input
                type="text"
                value={brandForm.slug}
                onChange={(e) =>
                  setBrandForm({ ...brandForm, slug: e.target.value })
                }
                placeholder="Slug (auto if blank)"
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 font-mono text-xs"
              />
              <input
                type="text"
                value={brandForm.tagline_en}
                onChange={(e) =>
                  setBrandForm({ ...brandForm, tagline_en: e.target.value })
                }
                placeholder="Tagline EN"
                className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs"
              />
              <label className="inline-flex h-9 items-center justify-center gap-1.5 rounded border border-[#E5E0D8] bg-white px-3 text-xs font-semibold text-[#1C1917] cursor-pointer">
                {uploadingFor === "brand" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5 text-[#C2592B]" />
                )}
                <span>{brandForm.logo_url ? "Logo Uploaded" : "Upload Logo"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void uploadLogo("brand", e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={savingBrand}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1C1917] px-4 text-xs font-semibold text-white hover:bg-[#C2592B] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{brandForm.id ? "Update Brand" : "Add Brand"}</span>
            </button>
          </form>

          <ul className="divide-y divide-[#E5E0D8] rounded-lg border border-[#E5E0D8]">
            {brands.map((brand) => (
              <li
                key={brand.id ?? brand.slug}
                className="flex items-center justify-between gap-2 p-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#1C1917]">{brand.name}</p>
                  <p className="text-[11px] text-[#6B655E]">
                    /{brand.slug} • {brand.tagline_en}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBrandForm(brand)}
                    className="rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 py-1 text-[11px] font-semibold text-[#1C1917] cursor-pointer"
                  >
                    Edit
                  </button>
                  {brand.id && (
                    <button
                      type="button"
                      onClick={() => void deleteBrand(brand.id)}
                      aria-label={`Delete ${brand.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E5E0D8] text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
