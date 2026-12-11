"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit, Plus, Search, Trash2 } from "lucide-react";
import { formatBDT } from "@/lib/i18n";
import type { BrandRecord, CategoryRecord } from "@/types/store";

export interface AdminProductListItem {
  id: string;
  slug: string;
  name_en: string;
  name_bn: string;
  brand_slug: string;
  category_slug: string;
  condition: "brand_new" | "pre_owned";
  base_price: number;
  is_active: boolean;
  is_featured: boolean;
  is_flash_deal: boolean;
  product_images?: Array<{ url: string; is_primary: boolean }>;
  product_variants?: Array<{ sku: string; stock_qty: number }>;
}

interface AdminProductsListProps {
  initialProducts: AdminProductListItem[];
  categories: CategoryRecord[];
  brands: BrandRecord[];
}

export function AdminProductsList({
  initialProducts,
  categories,
  brands,
}: AdminProductsListProps) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<AdminProductListItem | null>(
    null
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category_slug !== categoryFilter) {
        return false;
      }
      if (brandFilter !== "all" && p.brand_slug !== brandFilter) {
        return false;
      }
      if (conditionFilter !== "all" && p.condition !== conditionFilter) {
        return false;
      }
      if (statusFilter === "active" && !p.is_active) return false;
      if (statusFilter === "inactive" && p.is_active) return false;

      if (q) {
        const skus = (p.product_variants ?? [])
          .map((v) => v.sku.toLowerCase())
          .join(" ");
        const hay = `${p.name_en} ${p.name_bn} ${p.slug} ${skus}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    products,
    query,
    categoryFilter,
    brandFilter,
    conditionFilter,
    statusFilter,
  ]);

  const handleToggle = async (
    product: AdminProductListItem,
    field: "is_active" | "is_featured" | "is_flash_deal"
  ) => {
    const nextValue = !product[field];
    setBusyId(product.id);
    setProducts((prev) =>
      prev.map((item) =>
        item.id === product.id ? { ...item, [field]: nextValue } : item
      )
    );

    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: nextValue }),
      });
      if (!res.ok) {
        throw new Error("Toggle failed");
      }
      router.refresh();
    } catch {
      // Revert on failure
      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id ? { ...item, [field]: !nextValue } : item
        )
      );
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      const res = await fetch(`/api/admin/products/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
        setDeleteTarget(null);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
            Products Catalog ({filtered.length})
          </h1>
          <p className="text-xs text-[#6B655E]">
            Manage gadgets, pricing, variants, and storefront visibility.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white hover:bg-[#9E441E]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Product</span>
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#E5E0D8] bg-white p-3.5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B655E]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or SKU..."
            className="h-9 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-8 pr-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917]"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name_en}
            </option>
          ))}
        </select>

        <select
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="h-9 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917]"
        >
          <option value="all">All Brands</option>
          {brands.map((b) => (
            <option key={b.slug} value={b.slug}>
              {b.name}
            </option>
          ))}
        </select>

        <select
          value={conditionFilter}
          onChange={(e) => setConditionFilter(e.target.value)}
          className="h-9 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917]"
        >
          <option value="all">All Conditions</option>
          <option value="brand_new">Brand New</option>
          <option value="pre_owned">Pre-Owned</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs font-semibold text-[#1C1917]"
        >
          <option value="all">All Status</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E0D8] bg-[#FAF9F7] text-[11px] uppercase tracking-wider text-[#6B655E]">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Base Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Flags</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]">
              {filtered.map((product) => {
                const thumb =
                  product.product_images?.find((i) => i.is_primary)?.url ??
                  product.product_images?.[0]?.url ??
                  "/images/products/detail-retail-box.svg";
                const totalStock = (product.product_variants ?? []).reduce(
                  (sum, v) => sum + (v.stock_qty ?? 0),
                  0
                );

                return (
                  <tr key={product.id} className="hover:bg-[#FAF9F7]/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded border border-[#E5E0D8] bg-[#FAF9F7] p-1">
                          <Image
                            src={thumb}
                            alt={product.name_en}
                            width={44}
                            height={44}
                            unoptimized
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[#1C1917] truncate max-w-[240px]">
                            {product.name_en}
                          </p>
                          <p className="text-[11px] text-[#6B655E] truncate max-w-[240px]">
                            {product.name_bn}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 capitalize text-[#6B655E]">
                      {product.category_slug}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#1C1917] tabular-nums">
                      {formatBDT(product.base_price, "en")}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                          totalStock <= 3
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : "border-[#E5E0D8] bg-[#FAF9F7] text-[#1C1917]"
                        }`}
                      >
                        {totalStock} units
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === product.id}
                          onClick={() => void handleToggle(product, "is_active")}
                          className={`rounded px-2 py-0.5 text-[10.5px] font-semibold border cursor-pointer ${
                            product.is_active
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E]"
                          }`}
                        >
                          {product.is_active ? "Active" : "Hidden"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === product.id}
                          onClick={() => void handleToggle(product, "is_featured")}
                          className={`rounded px-2 py-0.5 text-[10.5px] font-semibold border cursor-pointer ${
                            product.is_featured
                              ? "border-[#C2592B]/30 bg-[#F7EBE4] text-[#9E441E]"
                              : "border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E]"
                          }`}
                        >
                          Featured
                        </button>
                        <button
                          type="button"
                          disabled={busyId === product.id}
                          onClick={() =>
                            void handleToggle(product, "is_flash_deal")
                          }
                          className={`rounded px-2 py-0.5 text-[10.5px] font-semibold border cursor-pointer ${
                            product.is_flash_deal
                              ? "border-[#1C1917] bg-[#1C1917] text-white"
                              : "border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E]"
                          }`}
                        >
                          Flash
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/admin/products/${product.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B]"
                        >
                          <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          aria-label={`Delete ${product.name_en}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden space-y-2.5">
        {filtered.map((product) => {
          const thumb =
            product.product_images?.find((i) => i.is_primary)?.url ??
            product.product_images?.[0]?.url ??
            "/images/products/detail-retail-box.svg";
          const totalStock = (product.product_variants ?? []).reduce(
            (sum, v) => sum + (v.stock_qty ?? 0),
            0
          );

          return (
            <div
              key={product.id}
              className="rounded-lg border border-[#E5E0D8] bg-white p-3 space-y-2.5"
            >
              <div className="flex gap-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded border border-[#E5E0D8] bg-[#FAF9F7] p-1">
                  <Image
                    src={thumb}
                    alt={product.name_en}
                    width={56}
                    height={56}
                    unoptimized
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#1C1917]">
                    {product.name_en}
                  </p>
                  <p className="text-[11px] capitalize text-[#6B655E]">
                    {product.category_slug} • {totalStock} in stock
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#1C1917] tabular-nums">
                    {formatBDT(product.base_price, "en")}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E0D8] pt-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleToggle(product, "is_active")}
                    className={`rounded border px-2 py-1 text-[10.5px] font-semibold cursor-pointer ${
                      product.is_active
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E]"
                    }`}
                  >
                    {product.is_active ? "Active" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggle(product, "is_featured")}
                    className={`rounded border px-2 py-1 text-[10.5px] font-semibold cursor-pointer ${
                      product.is_featured
                        ? "border-[#C2592B]/30 bg-[#F7EBE4] text-[#9E441E]"
                        : "border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E]"
                    }`}
                  >
                    Featured
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917]"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(product)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] bg-white text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/55 p-4"
        >
          <div className="w-full max-w-sm rounded-lg border border-[#E5E0D8] bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-[#1C1917]">
              Delete Product?
            </h2>
            <p className="text-xs text-[#6B655E]">
              Are you sure you want to permanently delete{" "}
              <span className="font-bold text-[#1C1917]">
                {deleteTarget.name_en}
              </span>
              ? This will remove all its variants, specifications, and uploaded photos.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-md border border-[#E5E0D8] bg-white px-4 text-xs font-semibold text-[#1C1917] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => void confirmDelete()}
                className="h-9 rounded-md bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
