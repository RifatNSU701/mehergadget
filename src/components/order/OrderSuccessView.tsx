"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  MessageCircle,
  PackageSearch,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  UserCheck,
} from "lucide-react";
import { DEFAULT_STORE_SETTINGS } from "@/config/storeSettings";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { validateRealEmail } from "@/lib/emailValidation";
import { formatBDT, toBengaliDigits } from "@/lib/i18n";
import { getOrderByNumber } from "@/lib/orderService";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Order } from "@/types/store";
import { BdtPrice } from "@/components/ui/BdtPrice";

interface OrderSuccessViewProps {
  orderNumber: string;
}

export function OrderSuccessView({ orderNumber }: OrderSuccessViewProps) {
  const searchParams = useSearchParams();
  const accountParam = searchParams.get("account");
  const emailParam = searchParams.get("email") ?? "";
  const { lang, t } = useLanguage();
  const { user, isLoading: authLoading } = useCustomerAuth();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [copiedId, setCopiedId] = useState(false);

  const [activateEmail, setActivateEmail] = useState("");
  const [activatePassword, setActivatePassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [activating, setActivating] = useState(false);
  const [activateError, setActivateError] = useState<string | null>(null);
  const [activationOutcome, setActivationOutcome] = useState<
    "idle" | "pending_verification" | "exists"
  >("idle");
  const [pendingEmail, setPendingEmail] = useState(emailParam);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    let cancelled = false;
    void getOrderByNumber(orderNumber).then((found) => {
      if (!cancelled) {
        setOrder(found);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [orderNumber]);

  const handleCopyId = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.order_number);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard unavailability
    }
  };

  const handleActivateAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!order || activating) return;

    const emailCheck = validateRealEmail(activateEmail, lang);
    if (!emailCheck.valid) {
      setActivateError(emailCheck.error);
      return;
    }
    if (activatePassword.length < 6) {
      setActivateError(t.checkout.errors.accountPasswordMin);
      return;
    }

    setActivateError(null);
    setActivating(true);
    try {
      const res = await fetch("/api/account/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: order.order_number,
          email: emailCheck.normalized,
          password: activatePassword,
          lang,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        requiresVerification?: boolean;
        emailExists?: boolean;
        error?: string;
      };

      if (res.status === 201) {
        setPendingEmail(emailCheck.normalized);
        setActivationOutcome("pending_verification");
        setResendCooldown(60);
        return;
      }

      if (res.status === 409 || data.emailExists) {
        setActivationOutcome("exists");
        return;
      }

      setActivateError(
        data.error ??
          (lang === "bn"
            ? "অ্যাকাউন্ট সক্রিয় করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।"
            : "Could not activate your account. Please try again.")
      );
    } catch {
      setActivateError(
        lang === "bn"
          ? "নেটওয়ার্ক ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
          : "Network error. Please try again."
      );
    } finally {
      setActivating(false);
    }
  };

  const handleResendVerification = async () => {
    if (resending || resendCooldown > 0) return;
    const emailCheck = validateRealEmail(pendingEmail, lang);
    if (!emailCheck.valid) {
      setResendError(emailCheck.error);
      return;
    }

    setResending(true);
    setResendNotice(null);
    setResendError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: emailCheck.normalized,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
        },
      });
      if (error) {
        setResendError(error.message);
      } else {
        setResendNotice(t.account.verificationResentNotice);
        setResendCooldown(60);
      }
    } catch {
      setResendError(
        lang === "bn"
          ? "ভেরিফিকেশন ইমেইল পাঠানো যায়নি।"
          : "Could not resend verification email."
      );
    } finally {
      setResending(false);
    }
  };

  const whatsappHref = useMemo(() => {
    if (!order) return "#";
    const lines = [
      `*${t.orderSuccess.whatsappHeader}*`,
      `${t.orderSuccess.orderIdLabel}: ${order.order_number}`,
      `${t.orderSuccess.customerName}: ${order.customer_name}`,
      `${t.orderSuccess.phone}: ${order.customer_phone}`,
      `${t.orderSuccess.address}: ${order.shipping_address}`,
      "",
      ...order.items.map(
        (item) =>
          `• ${lang === "bn" && item.product_name_bn ? item.product_name_bn : item.product_name} (${item.variant_label}) × ${item.quantity} = ${formatBDT(item.line_total, lang)}`
      ),
      "",
      `${t.orderSuccess.grandTotal}: ${formatBDT(order.grand_total, lang)}`,
      order.advance_paid > 0
        ? `${t.orderSuccess.advancePaid}: ${formatBDT(order.advance_paid, lang)} | ${t.orderSuccess.dueOnDelivery}: ${formatBDT(order.due_on_delivery, lang)}`
        : `${t.orderSuccess.dueOnDelivery}: ${formatBDT(order.due_on_delivery, lang)}`,
    ];
    return `https://wa.me/${DEFAULT_STORE_SETTINGS.whatsapp_number}?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [order, lang, t]);

  if (order === undefined) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#6B655E]">
        Loading receipt...
      </div>
    );
  }

  if (order === null) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-[#E5E0D8] bg-white p-8 text-center">
          <h1 className="text-lg font-bold text-[#1C1917]">
            {t.orderSuccess.notFoundTitle}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#6B655E]">
            {t.orderSuccess.notFoundDesc}
          </p>
          <Link
            href="/track-order"
            className="mt-5 inline-flex h-10 items-center rounded-md bg-[#C2592B] px-5 text-xs font-semibold text-white hover:bg-[#9E441E]"
          >
            {t.orderSuccess.goTrackBtn}
          </Link>
        </div>
      </div>
    );
  }

  const statusText = t.trackOrder.steps[order.status];
  const paymentStatusText =
    t.trackOrder.paymentBadges[order.payment_verification_status];
  const isAccountCreated = accountParam === "created";
  const isPendingVerification =
    accountParam === "pending_verification" ||
    activationOutcome === "pending_verification";
  const isAccountExists =
    accountParam === "exists" || activationOutcome === "exists";

  return (
    <div className="mx-auto max-w-4xl px-3.5 py-6 sm:px-6 sm:py-10 space-y-5">
      <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        {/* Matte Espresso Receipt Header */}
        <div className="bg-[#1C1917] px-5 py-6 sm:px-8 sm:py-7 text-white">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#C2592B]/40 bg-[#C2592B]/20 px-2.5 py-1 text-xs font-semibold text-[#F4B89A]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.orderSuccess.badge}
              </span>

              {isAccountCreated && (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-950/60 px-2.5 py-1 text-xs font-semibold text-emerald-200">
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.orderSuccess.accountActivatedBadge}
                </span>
              )}
            </div>

            <span className="rounded-md border border-[#3E3834] bg-[#292524] px-2.5 py-1 text-xs font-semibold text-stone-200">
              {t.orderSuccess.statusLabel}: {statusText}
            </span>
          </div>

          <h1 className="mt-3 text-xl sm:text-2xl font-bold tracking-tight">
            {t.orderSuccess.title}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-stone-300">
            {t.orderSuccess.subtitle}
          </p>

          {/* Order ID Box */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#3E3834] bg-[#292524] px-4 py-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-stone-400">
                {t.orderSuccess.orderIdLabel}
              </p>
              <p className="mt-0.5 text-lg font-bold tracking-wide text-white tabular-nums">
                {order.order_number}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyId}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#3E3834] bg-[#1C1917] px-3 text-xs font-semibold text-white hover:border-[#C2592B] cursor-pointer"
            >
              {copiedId ? (
                <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#D97745]" aria-hidden="true" />
              )}
              <span>
                {copiedId ? t.orderSuccess.copied : t.orderSuccess.copyOrderId}
              </span>
            </button>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="p-5 sm:p-8 space-y-6">
          {/* Customer + Payment Split */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-4 space-y-2 text-xs">
              <h2 className="font-bold uppercase tracking-wider text-[#1C1917]">
                {t.orderSuccess.customerDetailsTitle}
              </h2>
              <p className="text-[#6B655E]">
                <span className="font-semibold text-[#1C1917]">
                  {t.orderSuccess.customerName}:
                </span>{" "}
                {order.customer_name}
              </p>
              <p className="text-[#6B655E] tabular-nums">
                <span className="font-semibold text-[#1C1917]">
                  {t.orderSuccess.phone}:
                </span>{" "}
                {order.customer_phone}
              </p>
              <p className="text-[#6B655E]">
                <span className="font-semibold text-[#1C1917]">
                  {t.orderSuccess.deliveryZone}:
                </span>{" "}
                {order.delivery_zone === "dhaka"
                  ? t.orderSuccess.dhakaZone
                  : t.orderSuccess.nationwideZone}
              </p>
              <p className="text-[#6B655E]">
                <span className="font-semibold text-[#1C1917]">
                  {t.orderSuccess.address}:
                </span>{" "}
                {order.shipping_address}
              </p>
              {order.delivery_note && (
                <p className="text-[#6B655E]">
                  <span className="font-semibold text-[#1C1917]">
                    {t.orderSuccess.note}:
                  </span>{" "}
                  {order.delivery_note}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-4 space-y-2 text-xs">
              <h2 className="font-bold uppercase tracking-wider text-[#1C1917]">
                {t.orderSuccess.paymentSummaryTitle}
              </h2>
              <p className="text-[#6B655E]">
                <span className="font-semibold text-[#1C1917]">
                  {t.orderSuccess.paymentMethod}:
                </span>{" "}
                {order.payment_method === "cod"
                  ? t.checkout.codTitle
                  : order.wallet_provider === "nagad"
                    ? t.checkout.nagad
                    : t.checkout.bkash}
              </p>
              <p className="text-[#6B655E]">
                <span className="font-semibold text-[#1C1917]">
                  {t.orderSuccess.paymentStatusLabel}:
                </span>{" "}
                <span className="inline-flex rounded border border-[#C2592B]/25 bg-[#F7EBE4] px-2 py-0.5 text-[11px] font-semibold text-[#9E441E]">
                  {paymentStatusText}
                </span>
              </p>
              {order.sender_phone && (
                <p className="text-[#6B655E] tabular-nums">
                  <span className="font-semibold text-[#1C1917]">
                    {t.orderSuccess.walletNumber}:
                  </span>{" "}
                  {order.sender_phone}
                </p>
              )}
              {order.trx_id && (
                <p className="text-[#6B655E] font-mono">
                  <span className="font-sans font-semibold text-[#1C1917]">
                    {t.orderSuccess.trxId}:
                  </span>{" "}
                  {order.trx_id}
                </p>
              )}
              <div className="border-t border-[#E5E0D8] pt-2 space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#6B655E]">
                    {t.orderSuccess.subtotal}
                  </span>
                  <BdtPrice
                    amount={order.subtotal}
                    className="font-semibold text-[#1C1917]"
                  />
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B655E]">
                    {t.orderSuccess.deliveryFee}
                  </span>
                  <BdtPrice
                    amount={order.delivery_fee}
                    className="font-semibold text-[#1C1917]"
                  />
                </div>
                {(order.discount_amount ?? 0) > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>
                      {t.orderSuccess.couponDiscount}
                      {order.coupon_code ? ` (${order.coupon_code})` : ""}
                    </span>
                    <span>
                      -<BdtPrice amount={order.discount_amount ?? 0} />
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#1C1917]">
                  <span>{t.orderSuccess.grandTotal}</span>
                  <BdtPrice amount={order.grand_total} />
                </div>
                {order.advance_paid > 0 && (
                  <div className="flex justify-between text-[#9E441E] font-semibold">
                    <span>{t.orderSuccess.advancePaid}</span>
                    <BdtPrice amount={order.advance_paid} />
                  </div>
                )}
                <div className="flex justify-between font-bold text-[#1C1917]">
                  <span>{t.orderSuccess.dueOnDelivery}</span>
                  <BdtPrice amount={order.due_on_delivery} />
                </div>
              </div>
            </div>
          </div>

          {/* Items List */}
          <div>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#1C1917]">
              {t.orderSuccess.itemsTitle}
            </h2>
            <ul className="divide-y divide-[#E5E0D8] rounded-lg border border-[#E5E0D8]">
              {order.items.map((item) => {
                const name =
                  lang === "bn" && item.product_name_bn
                    ? item.product_name_bn
                    : item.product_name;
                const qtyStr =
                  lang === "bn"
                    ? toBengaliDigits(item.quantity)
                    : String(item.quantity);

                return (
                  <li key={item.id} className="flex items-center gap-3 p-3.5">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-1">
                      <Image
                        src={
                          item.product_image ??
                          "/images/products/detail-retail-box.svg"
                        }
                        alt={name}
                        width={56}
                        height={56}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs sm:text-sm font-bold text-[#1C1917]">
                        {name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#6B655E]">
                        {item.variant_label} • {t.checkout.qtyShort}: {qtyStr}
                      </p>
                    </div>
                    <BdtPrice
                      amount={item.line_total}
                      className="text-sm font-bold text-[#1C1917] shrink-0"
                    />
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center pt-1">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#C2592B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#9E441E]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t.orderSuccess.sendWhatsappBtn}</span>
            </a>

            <Link
              href={`/track-order?order=${encodeURIComponent(order.order_number)}&phone=${encodeURIComponent(order.customer_phone)}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#1C1917] bg-white px-5 text-xs sm:text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#1C1917] hover:text-white"
            >
              <PackageSearch className="h-4 w-4" aria-hidden="true" />
              <span>{t.orderSuccess.trackOrderBtn}</span>
            </Link>

            <Link
              href="/shop"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-5 text-xs sm:text-sm font-semibold text-[#1C1917] hover:border-[#C2592B]"
            >
              <ShoppingBag className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
              <span>{t.orderSuccess.continueShoppingBtn}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Post-Order Account Status / 1-Step Guest Activation Card */}
      {isAccountCreated ? (
        <div className="flex flex-col gap-3 rounded-lg border border-[#E5E0D8] bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1C1917]">
            <UserCheck className="h-4 w-4 shrink-0 text-[#C2592B]" aria-hidden="true" />
            <span>{t.orderSuccess.accountActivatedBadge}</span>
          </div>
          <Link
            href="/account"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-md border border-[#1C1917] bg-[#FAF9F7] px-4 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#1C1917] hover:text-white"
          >
            {t.orderSuccess.myAccountBtn}
          </Link>
        </div>
      ) : isPendingVerification && !user ? (
        <div className="rounded-lg border border-[#C2592B]/30 bg-[#FAF9F7] p-5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] text-[#9E441E]">
              <MailCheck className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm sm:text-base font-bold text-[#1C1917]">
                {t.orderSuccess.verifyEmailBannerTitle}
              </h2>
              <p className="mt-1 text-xs text-[#6B655E]">
                {t.orderSuccess.verifyEmailBannerDesc}
                {pendingEmail && (
                  <span className="mt-1 block font-semibold text-[#1C1917]">
                    {pendingEmail}
                  </span>
                )}
              </p>
            </div>
          </div>

          {resendNotice && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              {resendNotice}
            </div>
          )}
          {resendError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {resendError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            {!emailParam && !pendingEmail && (
              <input
                type="email"
                value={pendingEmail}
                onChange={(e) => setPendingEmail(e.target.value)}
                placeholder={t.checkout.createAccountEmailPlaceholder}
                className="h-10 rounded-md border border-[#E5E0D8] bg-white px-3 text-xs text-[#1C1917] focus:border-[#C2592B] focus:outline-none"
              />
            )}
            <button
              type="button"
              disabled={resending || resendCooldown > 0}
              onClick={() => void handleResendVerification()}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#1C1917] bg-white px-4 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#1C1917] hover:text-white disabled:opacity-60 cursor-pointer"
            >
              {resending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {resending
                  ? t.account.resendingVerificationBtn
                  : resendCooldown > 0
                    ? `${t.account.resendCooldownLabel} ${lang === "bn" ? toBengaliDigits(resendCooldown) : resendCooldown}s`
                    : t.account.resendVerificationBtn}
              </span>
            </button>

            <Link
              href="/account/login"
              className="inline-flex h-10 items-center rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E]"
            >
              {t.orderSuccess.signInLink}
            </Link>
          </div>
        </div>
      ) : isAccountExists && !user ? (
        <div className="flex flex-col gap-3 rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="space-y-0.5">
            <p className="text-xs sm:text-sm font-bold text-[#1C1917]">
              {t.orderSuccess.accountExistsTitle}
            </p>
            <p className="text-xs text-[#6B655E]">
              {t.orderSuccess.accountExistsDesc}
            </p>
          </div>
          <Link
            href="/account/login"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-[#1C1917] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#C2592B]"
          >
            {t.orderSuccess.signInLink}
          </Link>
        </div>
      ) : (
        !user &&
        !authLoading &&
        isSupabaseConfigured() && (
          <section className="rounded-lg border border-[#E5E0D8] bg-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E5E0D8] bg-[#FAF9F7] text-[#C2592B]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-[#1C1917]">
                  {t.orderSuccess.activateTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#6B655E]">
                  {t.orderSuccess.activateSubtitle}
                </p>
              </div>
            </div>

            {activateError && (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {activateError}
              </div>
            )}

            <form
              onSubmit={(e) => void handleActivateAccount(e)}
              noValidate
              className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-5">
                <label
                  htmlFor="activate-email"
                  className="block text-xs font-semibold text-[#1C1917]"
                >
                  {t.checkout.createAccountEmailLabel} *
                </label>
                <input
                  id="activate-email"
                  type="email"
                  autoComplete="email"
                  value={activateEmail}
                  onChange={(e) => {
                    setActivateEmail(e.target.value);
                    if (activateError) setActivateError(null);
                  }}
                  placeholder={t.checkout.createAccountEmailPlaceholder}
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="activate-password"
                  className="block text-xs font-semibold text-[#1C1917]"
                >
                  {t.checkout.createAccountPasswordLabel} *
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="activate-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={activatePassword}
                    onChange={(e) => {
                      setActivatePassword(e.target.value);
                      if (activateError) setActivateError(null);
                    }}
                    placeholder={t.checkout.createAccountPasswordPlaceholder}
                    className="min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-3 pr-10 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:bg-white focus:outline-none"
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
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={activating}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#1C1917] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#C2592B] disabled:opacity-60 cursor-pointer"
                >
                  {activating && (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {activating
                      ? t.orderSuccess.activatingBtn
                      : t.orderSuccess.activateBtn}
                  </span>
                </button>
              </div>
            </form>
          </section>
        )
      )}
    </div>
  );
}
