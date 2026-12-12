"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import { DEFAULT_STORE_SETTINGS } from "@/config/storeSettings";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useHydrated } from "@/hooks/useHydrated";
import { validateRealEmail } from "@/lib/emailValidation";
import { toBengaliDigits } from "@/lib/i18n";
import {
  createOrder,
  isValidBdPhone,
  normalizeDigits,
} from "@/lib/orderService";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useCartStore } from "@/store/cartStore";
import type { StoreSettings, WalletProvider } from "@/types/store";
import { BdtPrice } from "@/components/ui/BdtPrice";

interface CheckoutViewProps {
  storeSettings?: StoreSettings;
}

interface FormErrors {
  fullName?: string;
  phone?: string;
  address?: string;
  senderPhone?: string;
  trxId?: string;
  advanceAmount?: string;
  accountEmail?: string;
  accountPassword?: string;
}

export function CheckoutView({ storeSettings }: CheckoutViewProps) {
  const settings = storeSettings ?? DEFAULT_STORE_SETTINGS;
  const router = useRouter();
  const { lang, t } = useLanguage();
  const { user, profile, isLoading: authLoading } = useCustomerAuth();
  const hydrated = useHydrated();
  const items = useCartStore((state) => state.items);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryZone, setDeliveryZone] = useState<"dhaka" | "nationwide">(
    "dhaka"
  );
  const [address, setAddress] = useState("");

  const profileSyncKey = profile
    ? `${profile.full_name}|${profile.phone}|${profile.default_address}`
    : "";
  const [prevProfileSyncKey, setPrevProfileSyncKey] = useState("");

  if (profileSyncKey && profileSyncKey !== prevProfileSyncKey) {
    setPrevProfileSyncKey(profileSyncKey);
    if (!fullName && profile?.full_name) setFullName(profile.full_name);
    if (!phone && profile?.phone) setPhone(profile.phone);
    if (!address && profile?.default_address) setAddress(profile.default_address);
  }
  const [deliveryNote, setDeliveryNote] = useState("");

  const [paymentMode, setPaymentMode] = useState<"cod" | "manual_wallet">(
    "cod"
  );
  const [walletProvider, setWalletProvider] =
    useState<WalletProvider>("bkash");
  const [senderPhone, setSenderPhone] = useState("");
  const [trxId, setTrxId] = useState("");
  const [advanceInput, setAdvanceInput] = useState(
    String(settings.dhaka_delivery_fee)
  );
  const [advanceCustomized, setAdvanceCustomized] = useState(false);

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [createAccount, setCreateAccount] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const activeItems = useMemo(() => (hydrated ? items : []), [hydrated, items]);

  const subtotal = useMemo(
    () =>
      activeItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [activeItems]
  );

  const totalSavings = useMemo(
    () =>
      activeItems.reduce(
        (sum, item) =>
          sum + Math.max(0, item.regularPrice - item.price) * item.quantity,
        0
      ),
    [activeItems]
  );

  const deliveryFee =
    deliveryZone === "dhaka"
      ? settings.dhaka_delivery_fee
      : settings.nationwide_delivery_fee;

  const couponDiscount = appliedCoupon
    ? Math.min(subtotal, appliedCoupon.discountAmount)
    : 0;
  const grandTotal = Math.max(0, subtotal - couponDiscount) + deliveryFee;

  const parsedAdvance = Number(normalizeDigits(advanceInput));
  const liveAdvancePaid =
    paymentMode === "manual_wallet" &&
    !Number.isNaN(parsedAdvance) &&
    parsedAdvance > 0
      ? Math.min(grandTotal, Math.round(parsedAdvance))
      : 0;
  const dueOnDelivery = Math.max(0, grandTotal - liveAdvancePaid);

  const handleZoneChange = (zone: "dhaka" | "nationwide") => {
    setDeliveryZone(zone);
    if (!advanceCustomized) {
      const fee =
        zone === "dhaka"
          ? settings.dhaka_delivery_fee
          : settings.nationwide_delivery_fee;
      setAdvanceInput(String(fee));
    }
  };

  const targetWalletNumber =
    walletProvider === "bkash"
      ? settings.bkash_number
      : settings.nagad_number;

  const targetWalletType =
    walletProvider === "bkash"
      ? settings.bkash_account_type
      : settings.nagad_account_type;

  const handleCopyWallet = async () => {
    try {
      await navigator.clipboard.writeText(targetWalletNumber.replace(/-/g, ""));
      setCopiedWallet(true);
      window.setTimeout(() => setCopiedWallet(false), 1800);
    } catch {
      // Clipboard unsupported
    }
  };

  const handleApplyCoupon = async () => {
    if (applyingCoupon) return;
    const trimmed = couponInput.trim().toUpperCase();
    if (!trimmed) {
      setCouponError(
        lang === "bn"
          ? "অনুগ্রহ করে একটি প্রোমো কোড লিখুন।"
          : "Please enter a promo code."
      );
      return;
    }

    setApplyingCoupon(true);
    setCouponError(null);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed, subtotal, lang }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        code?: string;
        discountAmount?: number;
        error?: string;
      };
      if (!res.ok || !data.valid || !data.code) {
        setAppliedCoupon(null);
        setCouponError(
          data.error ||
            (lang === "bn" ? "অবৈধ প্রোমো কোড।" : "Invalid promo code.")
        );
        return;
      }
      setAppliedCoupon({
        code: data.code,
        discountAmount: data.discountAmount ?? 0,
      });
      setCouponInput(data.code);
    } catch {
      setCouponError(
        lang === "bn"
          ? "প্রোমো কোড যাচাই করা যায়নি।"
          : "Could not verify promo code."
      );
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (fullName.trim().length < 2) {
      nextErrors.fullName = t.checkout.errors.nameRequired;
    }

    if (!phone.trim()) {
      nextErrors.phone = t.checkout.errors.phoneRequired;
    } else if (!isValidBdPhone(phone)) {
      nextErrors.phone = t.checkout.errors.phoneInvalid;
    }

    if (address.trim().length < 8) {
      nextErrors.address = t.checkout.errors.addressRequired;
    }

    if (paymentMode === "manual_wallet") {
      if (!isValidBdPhone(senderPhone)) {
        nextErrors.senderPhone = t.checkout.errors.senderPhoneInvalid;
      }
      if (trxId.trim().length < 4) {
        nextErrors.trxId = t.checkout.errors.trxIdRequired;
      }
      if (
        Number.isNaN(parsedAdvance) ||
        parsedAdvance < 1 ||
        parsedAdvance > grandTotal
      ) {
        nextErrors.advanceAmount = t.checkout.errors.advanceInvalid;
      }
    }

    if (createAccount && !user && isSupabaseConfigured()) {
      const emailCheck = validateRealEmail(accountEmail, lang);
      if (!emailCheck.valid) {
        nextErrors.accountEmail = emailCheck.error;
      }
      if (accountPassword.length < 6) {
        nextErrors.accountPassword = t.checkout.errors.accountPasswordMin;
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (isSubmitting || activeItems.length === 0) return;

    if (!validate()) {
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const order = await createOrder({
        customerName: fullName,
        customerPhone: phone,
        shippingAddress: address,
        deliveryZone,
        deliveryNote,
        paymentMode,
        walletProvider:
          paymentMode === "manual_wallet" ? walletProvider : undefined,
        senderPhone: paymentMode === "manual_wallet" ? senderPhone : undefined,
        trxId: paymentMode === "manual_wallet" ? trxId : undefined,
        advanceAmount:
          paymentMode === "manual_wallet" ? liveAdvancePaid : undefined,
        couponCode: appliedCoupon?.code,
        items: activeItems,
        lang,
      });

      let accountSuffix = "";
      if (createAccount && !user && isSupabaseConfigured()) {
        try {
          const emailCheck = validateRealEmail(accountEmail, lang);
          const trimmedEmail = emailCheck.valid
            ? emailCheck.normalized
            : accountEmail.trim().toLowerCase();
          const res = await fetch("/api/account/activate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderNumber: order.order_number,
              email: trimmedEmail,
              password: accountPassword,
              lang,
            }),
          });

          if (res.status === 201) {
            accountSuffix = `?account=pending_verification&email=${encodeURIComponent(trimmedEmail)}`;
          } else if (res.status === 409) {
            accountSuffix = "?account=exists";
          }
        } catch {
          // Non-blocking: order already succeeded
        }
      }

      setIsRedirecting(true);
      router.replace(`/order-success/${order.order_number}${accountSuffix}`);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : lang === "bn"
            ? "অর্ডার সম্পন্ন করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
            : "Could not place your order. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!hydrated || isRedirecting) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-[#6B655E]">
        {isRedirecting ? t.checkout.submittingBtn : "Loading..."}
      </div>
    );
  }

  if (activeItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-[#E5E0D8] bg-white p-8 sm:p-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E]">
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-lg font-bold text-[#1C1917]">
            {t.checkout.emptyTitle}
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-[#6B655E]">
            {t.checkout.emptySubtitle}
          </p>
          <Link
            href="/shop"
            className="mt-5 inline-flex h-10 items-center rounded-md bg-[#C2592B] px-5 text-xs font-semibold text-white hover:bg-[#9E441E]"
          >
            {t.checkout.browseShop}
          </Link>
        </div>
      </div>
    );
  }

  const totalQty = activeItems.reduce((sum, i) => sum + i.quantity, 0);
  const formattedQty =
    lang === "bn" ? toBengaliDigits(totalQty) : String(totalQty);

  const renderOrderSummaryContent = () => (
    <div className="space-y-4">
      <ul className="divide-y divide-[#E5E0D8]">
        {activeItems.map((item) => {
          const itemName = lang === "bn" ? item.name_bn : item.name_en;
          const qtyStr =
            lang === "bn"
              ? toBengaliDigits(item.quantity)
              : String(item.quantity);
          return (
            <li key={item.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-1">
                <Image
                  src={item.image}
                  alt={itemName}
                  width={56}
                  height={56}
                  unoptimized
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-xs font-bold text-[#1C1917]">
                  {itemName}
                </p>
                {item.variantLabel && (
                  <p className="mt-0.5 truncate text-[11px] text-[#6B655E]">
                    {item.variantLabel}
                  </p>
                )}
                <div className="mt-1 flex items-center justify-between text-xs">
                  <span className="text-[#6B655E]">
                    {t.checkout.qtyShort}: {qtyStr}
                  </span>
                  <BdtPrice
                    amount={item.price * item.quantity}
                    className="font-bold text-[#1C1917]"
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Promo / Coupon Code Input */}
      <div className="border-t border-[#E5E0D8] pt-3 space-y-2">
        <label
          htmlFor="checkout-promo-code"
          className="block text-xs font-semibold text-[#1C1917]"
        >
          {t.checkout.promoCodeLabel}
        </label>
        <div className="flex gap-2">
          <input
            id="checkout-promo-code"
            type="text"
            value={couponInput}
            disabled={Boolean(appliedCoupon)}
            onChange={(e) => {
              setCouponInput(e.target.value.toUpperCase());
              if (couponError) setCouponError(null);
            }}
            placeholder={t.checkout.promoCodePlaceholder}
            className="h-9 min-w-0 flex-1 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold uppercase text-[#1C1917] placeholder:normal-case placeholder:font-normal focus:border-[#C2592B] focus:bg-white focus:outline-none disabled:opacity-75"
          />
          {appliedCoupon ? (
            <button
              type="button"
              onClick={handleRemoveCoupon}
              className="h-9 shrink-0 rounded-md border border-[#E5E0D8] bg-white px-3 text-xs font-semibold text-red-600 hover:border-red-300 cursor-pointer"
            >
              {t.checkout.removeCouponBtn}
            </button>
          ) : (
            <button
              type="button"
              disabled={applyingCoupon}
              onClick={() => void handleApplyCoupon()}
              className="h-9 shrink-0 rounded-md bg-[#1C1917] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#C2592B] disabled:opacity-60 cursor-pointer"
            >
              {applyingCoupon
                ? t.checkout.applyingCouponBtn
                : t.checkout.applyCouponBtn}
            </button>
          )}
        </div>
        {appliedCoupon && (
          <p className="text-[11px] font-semibold text-emerald-700">
            {t.checkout.couponAppliedMsg} ({appliedCoupon.code})
          </p>
        )}
        {couponError && (
          <p className="text-[11px] font-medium text-red-600">{couponError}</p>
        )}
      </div>

      <div className="space-y-2 border-t border-[#E5E0D8] pt-3 text-xs">
        <div className="flex items-center justify-between text-[#6B655E]">
          <span>{t.checkout.itemsSubtotal}</span>
          <BdtPrice amount={subtotal} className="font-semibold text-[#1C1917]" />
        </div>

        {totalSavings > 0 && (
          <div className="flex items-center justify-between text-[#9E441E]">
            <span>{t.checkout.totalSavings}</span>
            <span className="font-semibold">
              -<BdtPrice amount={totalSavings} />
            </span>
          </div>
        )}

        {couponDiscount > 0 && (
          <div className="flex items-center justify-between text-emerald-700 font-semibold">
            <span>
              {t.checkout.couponDiscount} ({appliedCoupon?.code})
            </span>
            <span>
              -<BdtPrice amount={couponDiscount} />
            </span>
          </div>
        )}

        <div className="flex items-center justify-between text-[#6B655E]">
          <span>{t.checkout.deliveryFee}</span>
          <BdtPrice
            amount={deliveryFee}
            className="font-semibold text-[#1C1917]"
          />
        </div>

        <div className="flex items-center justify-between border-t border-[#E5E0D8] pt-2.5 text-sm font-bold text-[#1C1917]">
          <span>{t.checkout.grandTotal}</span>
          <BdtPrice amount={grandTotal} className="text-base text-[#1C1917]" />
        </div>

        {paymentMode === "manual_wallet" && (
          <div className="mt-2 space-y-1.5 rounded-md border border-[#C2592B]/20 bg-[#F7EBE4] p-2.5 text-xs">
            <div className="flex items-center justify-between text-[#9E441E]">
              <span className="font-semibold">{t.checkout.advancePaid}</span>
              <BdtPrice amount={liveAdvancePaid} className="font-bold" />
            </div>
            <div className="flex items-center justify-between text-[#1C1917]">
              <span className="font-semibold">{t.checkout.dueOnDelivery}</span>
              <BdtPrice amount={dueOnDelivery} className="font-bold" />
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-3.5 pt-4 pb-24 sm:px-6 sm:pt-6 lg:pb-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex items-center gap-1.5 text-xs text-[#6B655E]"
      >
        <Link href="/" className="hover:text-[#C2592B]">
          {t.pdp.home}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-semibold text-[#1C1917]">
          {t.checkout.breadcrumb}
        </span>
      </nav>

      <div className="mb-5 border-b border-[#E5E0D8] pb-3.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
          {t.checkout.title}
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#6B655E]">
          {t.checkout.subtitle}
        </p>
      </div>

      {/* Optional Sign-In / Signed-In Banner (Guest Checkout remains 100% frictionless) */}
      {!authLoading && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E0D8] bg-white px-4 py-2.5 text-xs">
          {user ? (
            <div className="flex items-center gap-2 text-[#1C1917]">
              <User className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
              <span>
                {t.checkout.signedInAs}{" "}
                <span className="font-bold">
                  {profile?.full_name || user.email}
                </span>
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 text-[#6B655E]">
              <User className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
              <span>{t.checkout.signInPrompt}</span>
              <Link
                href="/account/login?redirect=/checkout"
                className="font-semibold text-[#C2592B] hover:underline"
              >
                {t.checkout.signInLink} →
              </Link>
            </div>
          )}
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm font-medium text-red-700"
        >
          {submitError}
        </div>
      )}

      {/* Mobile Collapsible Order Summary (< lg) */}
      <div className="mb-4 overflow-hidden rounded-lg border border-[#E5E0D8] bg-white lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((prev) => !prev)}
          aria-expanded={mobileSummaryOpen}
          className="flex w-full items-center justify-between px-4 py-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
            <span className="text-xs font-bold text-[#1C1917]">
              {mobileSummaryOpen
                ? t.checkout.hideSummary
                : t.checkout.showSummary}{" "}
              ({formattedQty})
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#6B655E] transition-transform ${
                mobileSummaryOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </div>
          <BdtPrice
            amount={grandTotal}
            className="text-sm font-bold text-[#1C1917]"
          />
        </button>

        {mobileSummaryOpen && (
          <div className="border-t border-[#E5E0D8] px-4 py-3.5">
            {renderOrderSummaryContent()}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8"
      >
        {/* Left: Customer & Payment Form (7 cols) */}
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Customer Contact & Address */}
          <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#1C1917]">
              <MapPin className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
              <span>{t.checkout.customerSection}</span>
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="checkout-fullname"
                  className="block text-xs font-semibold text-[#1C1917]"
                >
                  {t.checkout.fullNameLabel} *
                </label>
                <input
                  id="checkout-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) {
                      setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }
                  }}
                  placeholder={t.checkout.fullNamePlaceholder}
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:bg-white focus:outline-none"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-semibold text-[#1C1917]"
                >
                  {t.checkout.phoneLabel} *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) {
                      setErrors((prev) => ({ ...prev, phone: undefined }));
                    }
                  }}
                  placeholder={t.checkout.phonePlaceholder}
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
                />
                <p className="mt-1 text-[11px] text-[#6B655E]">
                  {t.checkout.phoneHint}
                </p>
                {errors.phone && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.phone}
                  </p>
                )}
              </div>
            </div>

            {/* 2. Delivery Area Selector */}
            <div className="pt-1">
              <p className="text-xs font-semibold text-[#1C1917] mb-2">
                {t.checkout.deliveryAreaLabel} *
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label
                  className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                    deliveryZone === "dhaka"
                      ? "border-[#C2592B] bg-[#F7EBE4]/60"
                      : "border-[#E5E0D8] bg-[#FAF9F7] hover:border-[#C2592B]/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryZone"
                    checked={deliveryZone === "dhaka"}
                    onChange={() => handleZoneChange("dhaka")}
                    className="mt-0.5 h-4 w-4 accent-[#C2592B]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1C1917]">
                        {t.checkout.insideDhaka}
                      </span>
                      <BdtPrice
                        amount={settings.dhaka_delivery_fee}
                        className="text-xs font-bold text-[#9E441E]"
                      />
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#6B655E]">
                      {t.checkout.insideDhakaDesc}
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                    deliveryZone === "nationwide"
                      ? "border-[#C2592B] bg-[#F7EBE4]/60"
                      : "border-[#E5E0D8] bg-[#FAF9F7] hover:border-[#C2592B]/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryZone"
                    checked={deliveryZone === "nationwide"}
                    onChange={() => handleZoneChange("nationwide")}
                    className="mt-0.5 h-4 w-4 accent-[#C2592B]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1C1917]">
                        {t.checkout.outsideDhaka}
                      </span>
                      <BdtPrice
                        amount={settings.nationwide_delivery_fee}
                        className="text-xs font-bold text-[#9E441E]"
                      />
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#6B655E]">
                      {t.checkout.outsideDhakaDesc}
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Full Delivery Address */}
            <div>
              <label
                htmlFor="checkout-address"
                className="block text-xs font-semibold text-[#1C1917]"
              >
                {t.checkout.addressLabel} *
              </label>
              <textarea
                id="checkout-address"
                rows={2}
                required
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  if (errors.address) {
                    setErrors((prev) => ({ ...prev, address: undefined }));
                  }
                }}
                placeholder={t.checkout.addressPlaceholder}
                className="mt-1.5 min-h-[72px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 py-2.5 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:bg-white focus:outline-none"
              />
              {errors.address && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.address}
                </p>
              )}
            </div>

            {/* Optional Note */}
            <div>
              <label
                htmlFor="checkout-note"
                className="block text-xs font-semibold text-[#1C1917]"
              >
                {t.checkout.noteLabel}
              </label>
              <input
                id="checkout-note"
                type="text"
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                placeholder={t.checkout.notePlaceholder}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:bg-white focus:outline-none"
              />
            </div>
          </section>

          {/* 3. Payment Method Selector */}
          <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#1C1917]">
              <CreditCard
                className="h-4 w-4 text-[#C2592B]"
                aria-hidden="true"
              />
              <span>{t.checkout.paymentSection}</span>
            </h2>

            <div className="space-y-3">
              {/* Option A: Cash on Delivery */}
              <label
                className={`flex items-start gap-3 rounded-lg border p-3.5 sm:p-4 cursor-pointer transition-colors ${
                  paymentMode === "cod"
                    ? "border-[#C2592B] bg-[#F7EBE4]/50"
                    : "border-[#E5E0D8] bg-[#FAF9F7] hover:border-[#C2592B]/50"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMode"
                  checked={paymentMode === "cod"}
                  onChange={() => setPaymentMode("cod")}
                  className="mt-0.5 h-4 w-4 accent-[#C2592B]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#1C1917]">
                      {t.checkout.codTitle}
                    </span>
                    <span className="rounded border border-[#C2592B]/25 bg-[#F7EBE4] px-2 py-0.5 text-[10px] font-semibold text-[#9E441E]">
                      {t.checkout.codBadge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B655E]">
                    {t.checkout.codDescription}
                  </p>
                </div>
              </label>

              {/* Option B: Manual bKash / Nagad Advance */}
              <div
                className={`rounded-lg border transition-colors ${
                  paymentMode === "manual_wallet"
                    ? "border-[#C2592B] bg-white"
                    : "border-[#E5E0D8] bg-[#FAF9F7]"
                }`}
              >
                <label className="flex items-start gap-3 p-3.5 sm:p-4 cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMode"
                    checked={paymentMode === "manual_wallet"}
                    onChange={() => setPaymentMode("manual_wallet")}
                    className="mt-0.5 h-4 w-4 accent-[#C2592B]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Wallet
                        className="h-4 w-4 text-[#C2592B]"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-bold text-[#1C1917]">
                        {t.checkout.manualWalletTitle}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6B655E]">
                      {t.checkout.manualWalletSubtitle}
                    </p>
                  </div>
                </label>

                {paymentMode === "manual_wallet" && (
                  <div className="border-t border-[#E5E0D8] bg-[#FAF9F7] p-3.5 sm:p-4 space-y-4">
                    {/* Wallet Selector */}
                    <div>
                      <p className="text-xs font-semibold text-[#1C1917] mb-2">
                        {t.checkout.selectWallet}
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(["bkash", "nagad"] as const).map((provider) => {
                          const active = walletProvider === provider;
                          return (
                            <button
                              key={provider}
                              type="button"
                              onClick={() => setWalletProvider(provider)}
                              className={`min-h-[44px] rounded-md border px-3 text-xs font-bold transition-colors cursor-pointer ${
                                active
                                  ? "border-[#1C1917] bg-[#1C1917] text-white"
                                  : "border-[#E5E0D8] bg-white text-[#1C1917] hover:border-[#C2592B]"
                              }`}
                            >
                              {provider === "bkash"
                                ? t.checkout.bkash
                                : t.checkout.nagad}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Number Instruction Box */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E0D8] bg-white p-3">
                      <div>
                        <p className="text-[11px] font-medium text-[#6B655E]">
                          {t.checkout.sendToNumber} ({targetWalletType})
                        </p>
                        <p className="mt-0.5 text-base font-bold text-[#1C1917] tabular-nums">
                          {targetWalletNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyWallet}
                        className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
                      >
                        {copiedWallet ? (
                          <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
                        )}
                        <span>
                          {copiedWallet
                            ? t.checkout.copied
                            : t.checkout.copyNumber}
                        </span>
                      </button>
                    </div>

                    {/* Sender Phone, TrxID, Advance Amount */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="wallet-sender-phone"
                          className="block text-xs font-semibold text-[#1C1917]"
                        >
                          {t.checkout.senderPhoneLabel} *
                        </label>
                        <input
                          id="wallet-sender-phone"
                          type="tel"
                          inputMode="tel"
                          value={senderPhone}
                          onChange={(e) => {
                            setSenderPhone(e.target.value);
                            if (errors.senderPhone) {
                              setErrors((prev) => ({
                                ...prev,
                                senderPhone: undefined,
                              }));
                            }
                          }}
                          placeholder={t.checkout.senderPhonePlaceholder}
                          className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:outline-none tabular-nums"
                        />
                        {errors.senderPhone && (
                          <p className="mt-1 text-[11px] font-medium text-red-600">
                            {errors.senderPhone}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="wallet-trxid"
                          className="block text-xs font-semibold text-[#1C1917]"
                        >
                          {t.checkout.trxIdLabel} *
                        </label>
                        <input
                          id="wallet-trxid"
                          type="text"
                          value={trxId}
                          onChange={(e) => {
                            setTrxId(e.target.value);
                            if (errors.trxId) {
                              setErrors((prev) => ({
                                ...prev,
                                trxId: undefined,
                              }));
                            }
                          }}
                          placeholder={t.checkout.trxIdPlaceholder}
                          className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-xs uppercase text-[#1C1917] focus:border-[#C2592B] focus:outline-none"
                        />
                        {errors.trxId && (
                          <p className="mt-1 text-[11px] font-medium text-red-600">
                            {errors.trxId}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="wallet-advance"
                          className="block text-xs font-semibold text-[#1C1917]"
                        >
                          {t.checkout.advanceAmountLabel} *
                        </label>
                        <input
                          id="wallet-advance"
                          type="number"
                          min={1}
                          max={grandTotal}
                          inputMode="numeric"
                          value={advanceInput}
                          onChange={(e) => {
                            setAdvanceCustomized(true);
                            setAdvanceInput(e.target.value);
                            if (errors.advanceAmount) {
                              setErrors((prev) => ({
                                ...prev,
                                advanceAmount: undefined,
                              }));
                            }
                          }}
                          className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-xs font-bold text-[#1C1917] focus:border-[#C2592B] focus:outline-none tabular-nums"
                        />
                        {errors.advanceAmount && (
                          <p className="mt-1 text-[11px] font-medium text-red-600">
                            {errors.advanceAmount}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-[#6B655E]">
                      {t.checkout.advanceHint}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Optional 1-Step Account Creation (Guests Only) */}
          {!user && !authLoading && isSupabaseConfigured() && (
            <section className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createAccount}
                  onChange={(e) => {
                    setCreateAccount(e.target.checked);
                    if (!e.target.checked) {
                      setErrors((prev) => ({
                        ...prev,
                        accountEmail: undefined,
                        accountPassword: undefined,
                      }));
                    }
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#E5E0D8] accent-[#C2592B] cursor-pointer"
                />
                <span className="text-xs sm:text-sm font-semibold text-[#1C1917] leading-snug">
                  {t.checkout.createAccountLabel}
                </span>
              </label>

              {createAccount && (
                <div className="mt-4 grid grid-cols-1 gap-3.5 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="checkout-account-email"
                      className="block text-xs font-semibold text-[#1C1917]"
                    >
                      {t.checkout.createAccountEmailLabel} *
                    </label>
                    <input
                      id="checkout-account-email"
                      type="email"
                      autoComplete="email"
                      value={accountEmail}
                      onChange={(e) => {
                        setAccountEmail(e.target.value);
                        if (errors.accountEmail) {
                          setErrors((prev) => ({
                            ...prev,
                            accountEmail: undefined,
                          }));
                        }
                      }}
                      placeholder={t.checkout.createAccountEmailPlaceholder}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:outline-none"
                    />
                    {errors.accountEmail && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.accountEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-account-password"
                      className="block text-xs font-semibold text-[#1C1917]"
                    >
                      {t.checkout.createAccountPasswordLabel} *
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="checkout-account-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={accountPassword}
                        onChange={(e) => {
                          setAccountPassword(e.target.value);
                          if (errors.accountPassword) {
                            setErrors((prev) => ({
                              ...prev,
                              accountPassword: undefined,
                            }));
                          }
                        }}
                        placeholder={t.checkout.createAccountPasswordPlaceholder}
                        className="min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-white pl-3 pr-10 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? t.checkout.hidePassword
                            : t.checkout.showPassword
                        }
                        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {errors.accountPassword && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.accountPassword}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right: Sticky Desktop Order Summary (5 cols) */}
        <aside className="hidden lg:block lg:col-span-5">
          <div className="sticky top-28 rounded-lg border border-[#E5E0D8] bg-white p-5 space-y-4">
            <h2 className="border-b border-[#E5E0D8] pb-3 text-base font-bold text-[#1C1917]">
              {t.checkout.summaryTitle} ({formattedQty})
            </h2>

            {renderOrderSummaryContent()}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[#C2592B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#9E441E] active:bg-[#853817] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {isSubmitting
                  ? t.checkout.submittingBtn
                  : t.checkout.confirmOrderBtn}
              </span>
            </button>

            <div className="flex items-start gap-2 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3 text-[11.5px] text-[#6B655E]">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#C2592B]"
                aria-hidden="true"
              />
              <span>{t.checkout.termsNote}</span>
            </div>
          </div>
        </aside>
      </form>

      {/* Mobile Sticky Bottom Confirm Order Bar (lg:hidden) */}
      <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden border-t border-[#E5E0D8] bg-white px-3.5 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10.5px] font-medium text-[#6B655E] leading-none">
              {paymentMode === "manual_wallet"
                ? t.checkout.dueOnDelivery
                : t.checkout.grandTotal}
            </p>
            <BdtPrice
              amount={
                paymentMode === "manual_wallet" ? dueOnDelivery : grandTotal
              }
              className="mt-0.5 text-base font-bold text-[#1C1917]"
            />
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleSubmit()}
            className="flex min-h-[44px] flex-1 max-w-[220px] items-center justify-center gap-2 rounded-md bg-[#C2592B] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9E441E] active:bg-[#853817] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Truck className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isSubmitting
                ? t.checkout.submittingBtn
                : t.checkout.confirmOrderBtn}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
