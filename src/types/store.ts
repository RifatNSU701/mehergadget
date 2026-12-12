export type ProductCondition = "brand_new" | "pre_owned";
export type WarrantyType = "official" | "unofficial";
export type StockState = "in_stock" | "low_stock" | "out_of_stock";

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  is_primary: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  color_name: string;
  color_name_bn?: string;
  color_hex: string;
  storage: string;
  ram: string;
  region: string;
  price: number;
  regular_price: number;
  stock_qty: number;
}

export interface ProductSpec {
  group: "Display" | "Performance" | "Camera" | "Battery" | "General";
  label_en: string;
  label_bn: string;
  value_en: string;
  value_bn: string;
}

export interface Product {
  id: string;
  slug: string;
  name_en: string;
  name_bn: string;
  short_desc_en: string;
  short_desc_bn: string;
  description_en: string;
  description_bn: string;
  brand_slug: string;
  category_slug: string;
  condition: ProductCondition;
  warranty_type: WarrantyType;
  warranty_label_en: string;
  warranty_label_bn: string;
  base_price: number;
  regular_price: number;
  is_featured: boolean;
  is_flash_deal: boolean;
  is_active: boolean;
  images: ProductImage[];
  variants: ProductVariant[];
  specs: ProductSpec[];
}

export interface CategoryRecord {
  id?: string;
  slug: string;
  name_en: string;
  name_bn: string;
  subtitle_en: string;
  subtitle_bn: string;
  icon_name?: string;
  image_url?: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface BrandRecord {
  id?: string;
  slug: string;
  name: string;
  logo_url?: string;
  tagline_en: string;
  tagline_bn: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface Customer {
  id: string;
  auth_user_id?: string | null;
  full_name: string;
  phone: string;
  email: string;
  default_address: string;
  total_orders: number;
  total_spent: number;
  is_blocked: boolean;
  block_reason?: string;
  admin_notes: string;
  created_at?: string;
  updated_at?: string;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentVerificationStatus =
  | "unpaid"
  | "pending_verification"
  | "verified"
  | "paid"
  | "rejected";

export type PaymentMethod = "cod" | "bkash" | "nagad" | "card_emi";
export type WalletProvider = "bkash" | "nagad";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  sku: string;
  product_name: string;
  product_name_bn?: string;
  product_slug?: string;
  product_image?: string;
  variant_label: string;
  quantity: number;
  unit_price: number;
  regular_price?: number;
  line_total: number;
}

export interface Order {
  id: string;
  order_number: string;
  user_id?: string | null;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  delivery_zone: "dhaka" | "nationwide";
  delivery_fee: number;
  delivery_note?: string;
  subtotal: number;
  discount_total: number;
  coupon_code?: string;
  discount_amount?: number;
  grand_total: number;
  advance_paid: number;
  due_on_delivery: number;
  payment_method: PaymentMethod;
  payment_verification_status: PaymentVerificationStatus;
  wallet_provider?: WalletProvider;
  sender_phone?: string;
  trx_id?: string;
  status: OrderStatus;
  stock_restored?: boolean;
  admin_note?: string;
  items: OrderItem[];
  created_at: string;
  updated_at?: string;
}

export interface HeroBannerRecord {
  id: string;
  slot: "hero_slide" | "promo_top" | "promo_bottom";
  title_en: string;
  title_bn: string;
  subtitle_en: string;
  subtitle_bn: string;
  badge_en: string;
  badge_bn: string;
  price_label_en: string;
  price_label_bn: string;
  cta_label_en: string;
  cta_label_bn: string;
  cta_href: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
}

export interface StoreSettings {
  store_name: string;
  tagline_en: string;
  tagline_bn: string;
  hotline: string;
  whatsapp_number: string;
  support_email: string;
  showroom_address_en: string;
  showroom_address_bn: string;
  dhaka_delivery_fee: number;
  nationwide_delivery_fee: number;
  free_delivery_threshold: number;
  cod_advance_outside_dhaka: number;
  bkash_number: string;
  bkash_account_type: string;
  nagad_number: string;
  nagad_account_type: string;
  flash_deal_active: boolean;
}

export type SortOption = "featured" | "price-asc" | "price-desc" | "discount";

export interface ProductFilterParams {
  q?: string;
  category?: string;
  brands?: string[];
  minPrice?: number;
  maxPrice?: number;
  ram?: string[];
  storage?: string[];
  condition?: ProductCondition;
  warranty?: WarrantyType;
  inStockOnly?: boolean;
  sort?: SortOption;
}

export type CouponDiscountType = "fixed" | "percent";

export interface CouponRecord {
  id: string;
  code: string;
  discount_type: CouponDiscountType;
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ProductReviewRecord {
  id: string;
  product_id: string;
  user_id?: string | null;
  customer_name: string;
  rating: number;
  comment: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
  product_name_en?: string;
  product_slug?: string;
}
