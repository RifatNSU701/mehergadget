import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { createClient } from "@supabase/supabase-js";

const require = createRequire(import.meta.url);
const ts = require("typescript");

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local file not found in project root.");
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function loadTsModule(relativePath) {
  const fullPath = path.resolve(process.cwd(), relativePath);
  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const fn = new Function("exports", "require", "module", outputText);
  fn(mod.exports, (id) => {
    if (id.startsWith("@/")) {
      const target = id.replace("@/", "src/") + ".ts";
      return loadTsModule(target);
    }
    return require(id);
  }, mod);
  return mod.exports;
}

async function seed() {
  loadEnvLocal();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local"
    );
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { MOCK_CATEGORIES, MOCK_BRANDS, MOCK_PRODUCTS } = loadTsModule(
    "src/data/mockProducts.ts"
  );
  const { DEFAULT_STORE_SETTINGS } = loadTsModule(
    "src/config/storeSettings.ts"
  );
  const { DICTIONARY } = loadTsModule("src/lib/i18n.ts");

  // 1. Store Settings (singleton)
  const { error: settingsErr } = await supabase.from("store_settings").upsert(
    {
      id: "default",
      store_name: DEFAULT_STORE_SETTINGS.store_name,
      tagline_en: DICTIONARY.en.brandTagline,
      tagline_bn: DICTIONARY.bn.brandTagline,
      hotline: DEFAULT_STORE_SETTINGS.hotline,
      whatsapp_number: DEFAULT_STORE_SETTINGS.whatsapp_number,
      email: DEFAULT_STORE_SETTINGS.support_email,
      showroom_address_en: DEFAULT_STORE_SETTINGS.showroom_address_en,
      showroom_address_bn: DEFAULT_STORE_SETTINGS.showroom_address_bn,
      delivery_inside_dhaka: DEFAULT_STORE_SETTINGS.dhaka_delivery_fee,
      delivery_outside_dhaka: DEFAULT_STORE_SETTINGS.nationwide_delivery_fee,
      bkash_number: DEFAULT_STORE_SETTINGS.bkash_number,
      bkash_type: DEFAULT_STORE_SETTINGS.bkash_account_type,
      nagad_number: DEFAULT_STORE_SETTINGS.nagad_number,
      nagad_type: DEFAULT_STORE_SETTINGS.nagad_account_type,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );
  if (settingsErr) throw settingsErr;

  // 2. Categories
  const categoryIcons = {
    smartphones: "Smartphone",
    tablets: "Tablet",
    smartwatches: "Watch",
    audio: "Headphones",
    accessories: "PlugZap",
    "pre-owned": "RefreshCw",
  };
  const categoryRows = MOCK_CATEGORIES.map((cat, idx) => ({
    slug: cat.slug,
    name_en: cat.name_en,
    name_bn: cat.name_bn,
    subtitle_en: cat.subtitle_en,
    subtitle_bn: cat.subtitle_bn,
    icon_name: categoryIcons[cat.slug] ?? "Smartphone",
    image_url: "",
    sort_order: idx + 1,
    is_active: true,
  }));
  const { error: catErr } = await supabase
    .from("categories")
    .upsert(categoryRows, { onConflict: "slug" });
  if (catErr) throw catErr;

  // 3. Brands
  const brandRows = MOCK_BRANDS.map((brand, idx) => ({
    slug: brand.slug,
    name: brand.name,
    logo_url: "",
    tagline_en: brand.tagline_en,
    tagline_bn: brand.tagline_bn,
    sort_order: idx + 1,
    is_active: true,
  }));
  const { error: brandErr } = await supabase
    .from("brands")
    .upsert(brandRows, { onConflict: "slug" });
  if (brandErr) throw brandErr;

  // 4. Hero Banners
  const heroSlidesEn = DICTIONARY.en.hero.slides;
  const heroSlidesBn = DICTIONARY.bn.hero.slides;
  const promosEn = DICTIONARY.en.hero.promos;
  const promosBn = DICTIONARY.bn.hero.promos;

  const bannerRows = [
    ...heroSlidesEn.map((slide, idx) => {
      const bnSlide = heroSlidesBn[idx];
      return {
        id: slide.id,
        slot: "hero_slide",
        title_en: slide.title,
        title_bn: bnSlide.title,
        subtitle_en: slide.subtitle,
        subtitle_bn: bnSlide.subtitle,
        badge_en: slide.badge,
        badge_bn: bnSlide.badge,
        price_label_en: String(slide.price),
        price_label_bn: String(bnSlide.price),
        cta_label_en: slide.ctaLabel,
        cta_label_bn: bnSlide.ctaLabel,
        cta_href: slide.href,
        image_url: slide.image,
        sort_order: idx + 1,
        is_active: true,
      };
    }),
    ...promosEn.map((promo, idx) => {
      const bnPromo = promosBn[idx];
      return {
        id: promo.id,
        slot: idx === 0 ? "promo_top" : "promo_bottom",
        title_en: promo.title,
        title_bn: bnPromo.title,
        subtitle_en: promo.subtitle,
        subtitle_bn: bnPromo.subtitle,
        badge_en: promo.eyebrow,
        badge_bn: bnPromo.eyebrow,
        price_label_en: "",
        price_label_bn: "",
        cta_label_en: promo.cta,
        cta_label_bn: bnPromo.cta,
        cta_href: promo.href,
        image_url: promo.image,
        sort_order: idx + 1,
        is_active: true,
      };
    }),
  ];
  const { error: bannerErr } = await supabase
    .from("hero_banners")
    .upsert(bannerRows, { onConflict: "id" });
  if (bannerErr) throw bannerErr;

  // 5. Products + Images + Variants + Specs
  let imagesCount = 0;
  let variantsCount = 0;
  let specsCount = 0;

  for (const product of MOCK_PRODUCTS) {
    const { data: upsertedProduct, error: prodErr } = await supabase
      .from("products")
      .upsert(
        {
          slug: product.slug,
          name_en: product.name_en,
          name_bn: product.name_bn,
          short_desc_en: product.short_desc_en,
          short_desc_bn: product.short_desc_bn,
          description_en: product.description_en,
          description_bn: product.description_bn,
          brand_slug: product.brand_slug,
          category_slug: product.category_slug,
          condition: product.condition,
          warranty_type: product.warranty_type,
          warranty_label_en: product.warranty_label_en,
          warranty_label_bn: product.warranty_label_bn,
          base_price: product.base_price,
          regular_price: product.regular_price,
          is_featured: product.is_featured,
          is_flash_deal: product.is_flash_deal,
          is_active: product.is_active,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();

    if (prodErr) throw prodErr;
    const productId = upsertedProduct.id;

    // Replace images idempotently
    const { error: delImgErr } = await supabase
      .from("product_images")
      .delete()
      .eq("product_id", productId);
    if (delImgErr) throw delImgErr;

    if (product.images.length > 0) {
      const imageRows = product.images.map((img, idx) => ({
        product_id: productId,
        url: img.url,
        alt: img.alt,
        is_primary: img.is_primary,
        sort_order: idx + 1,
      }));
      const { error: insImgErr } = await supabase
        .from("product_images")
        .insert(imageRows);
      if (insImgErr) throw insImgErr;
      imagesCount += imageRows.length;
    }

    // Upsert variants by SKU
    if (product.variants.length > 0) {
      const variantRows = product.variants.map((v) => ({
        product_id: productId,
        sku: v.sku,
        color_name: v.color_name,
        color_name_bn: v.color_name_bn ?? "",
        color_hex: v.color_hex,
        ram: v.ram,
        storage: v.storage,
        region: v.region,
        price: v.price,
        regular_price: v.regular_price,
        stock_qty: v.stock_qty,
        is_active: true,
      }));
      const { error: varErr } = await supabase
        .from("product_variants")
        .upsert(variantRows, { onConflict: "sku" });
      if (varErr) throw varErr;
      variantsCount += variantRows.length;
    }

    // Replace specs idempotently
    const { error: delSpecErr } = await supabase
      .from("product_specs")
      .delete()
      .eq("product_id", productId);
    if (delSpecErr) throw delSpecErr;

    if (product.specs.length > 0) {
      const specRows = product.specs.map((s, idx) => ({
        product_id: productId,
        spec_group: s.group,
        label_en: s.label_en,
        label_bn: s.label_bn,
        value_en: s.value_en,
        value_bn: s.value_bn,
        sort_order: idx + 1,
      }));
      const { error: insSpecErr } = await supabase
        .from("product_specs")
        .insert(specRows);
      if (insSpecErr) throw insSpecErr;
      specsCount += specRows.length;
    }
  }

  console.log("MeherGadget Supabase Seed Summary:");
  console.log(`- store_settings: 1`);
  console.log(`- categories: ${categoryRows.length}`);
  console.log(`- brands: ${brandRows.length}`);
  console.log(`- hero_banners: ${bannerRows.length}`);
  console.log(`- products: ${MOCK_PRODUCTS.length}`);
  console.log(`- product_images: ${imagesCount}`);
  console.log(`- product_variants: ${variantsCount}`);
  console.log(`- product_specs: ${specsCount}`);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
