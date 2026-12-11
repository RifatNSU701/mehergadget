import type { MetadataRoute } from "next";
import { fetchCategories, fetchProducts } from "@/lib/dataService";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");
  const now = new Date();

  const staticPaths = [
    "",
    "/shop",
    "/offers",
    "/track-order",
    "/about",
    "/order-policy",
    "/return-warranty",
    "/delivery-info",
    "/privacy-policy",
  ];

  const [categories, products] = await Promise.all([
    fetchCategories(),
    fetchProducts(),
  ]);

  const staticEntries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/shop" || path === "/offers" ? "daily" : "monthly",
    priority: path === "" ? 1 : path === "/shop" || path === "/offers" ? 0.9 : 0.6,
  }));

  const categoryEntries: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${siteUrl}/category/${cat.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productEntries: MetadataRoute.Sitemap = products
    .filter((p) => p.is_active)
    .map((product) => ({
      url: `${siteUrl}/product/${product.slug}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    }));

  return [...staticEntries, ...categoryEntries, ...productEntries];
}
