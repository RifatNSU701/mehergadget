"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  PackageCheck,
  PackageSearch,
  Truck,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useHydrated } from "@/hooks/useHydrated";
import { toBengaliDigits } from "@/lib/i18n";
import {
  getLastLocalOrderRef,
  isValidBdPhone,
  SEEDED_ORDERS,
  trackOrder,
} from "@/lib/orderService";
import type { Order, OrderStatus } from "@/types/store";
import { BdtPrice } from "@/components/ui/BdtPrice";

const ORDER_STEP_SEQUENCE: Exclude<OrderStatus, "cancelled">[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

export function TrackOrderView() {
  const { lang, t } = useLanguage();
  const hydrated = useHydrated();
  const searchParams = useSearchParams();

  const initialOrderParam = searchParams.get("order") ?? "";
  const initialPhoneParam = searchParams.get("phone") ?? "";

  const [orderInput, setOrderInput] = useState(initialOrderParam);
  const [phoneInput, setPhoneInput] = useState(initialPhoneParam);
  const [matchedOrder, setMatchedOrder] = useState<Order | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const latestLocalRef = hydrated ? getLastLocalOrderRef() : null;

  useEffect(() => {
    if (!initialOrderParam || !initialPhoneParam) return;
    if (!isValidBdPhone(initialPhoneParam)) return;
    let cancelled = false;
    void trackOrder(initialOrderParam, initialPhoneParam).then((found) => {
      if (cancelled) return;
      if (!found) {
        setMatchedOrder(null);
      } else {
        setMatchedOrder(found);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [initialOrderParam, initialPhoneParam]);

  const runLookup = async (ordNum: string, ph: string) => {
    setErrorMsg(null);
    if (!ordNum.trim() || !isValidBdPhone(ph)) {
      setMatchedOrder(null);
      setErrorMsg(t.trackOrder.validationError);
      return;
    }

    setIsSearching(true);
    try {
      const found = await trackOrder(ordNum, ph);
      if (!found) {
        setMatchedOrder(null);
        setErrorMsg(t.trackOrder.notFoundError);
      } else {
        setMatchedOrder(found);
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void runLookup(orderInput, phoneInput);
  };

  const sampleSeed = SEEDED_ORDERS[0];

  const activeStepIdx =
    matchedOrder && matchedOrder.status !== "cancelled"
      ? ORDER_STEP_SEQUENCE.indexOf(matchedOrder.status)
      : -1;

  return (
    <div className="mx-auto max-w-4xl px-3.5 py-6 sm:px-6 sm:py-10 space-y-6">
      {/* Header & Lookup Card */}
      <div className="rounded-lg border border-[#E5E0D8] bg-white p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1C1917] text-[#D97745]">
            <PackageSearch className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
              {t.trackOrder.title}
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#6B655E]">
              {t.trackOrder.subtitle}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-5">
            <label
              htmlFor="track-order-id"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              {t.trackOrder.orderIdLabel}
            </label>
            <input
              id="track-order-id"
              type="text"
              value={orderInput}
              onChange={(e) => setOrderInput(e.target.value)}
              placeholder={t.trackOrder.orderIdPlaceholder}
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm uppercase text-[#1C1917] placeholder:normal-case placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="track-phone"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              {t.trackOrder.phoneLabel}
            </label>
            <input
              id="track-phone"
              type="tel"
              inputMode="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder={t.trackOrder.phonePlaceholder}
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={isSearching}
              className="min-h-[44px] w-full rounded-md bg-[#C2592B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#9E441E] active:bg-[#853817] disabled:opacity-60 cursor-pointer"
            >
              {t.trackOrder.trackBtn}
            </button>
          </div>
        </form>

        {/* Demo & Latest Local Order Quick Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3.5 py-2.5 text-xs">
          <div className="text-[#6B655E]">
            <span className="font-semibold text-[#1C1917]">
              {t.trackOrder.demoHintTitle}:
            </span>{" "}
            <span className="font-mono">{sampleSeed.order_number}</span> ·{" "}
            <span className="tabular-nums">{sampleSeed.customer_phone}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOrderInput(sampleSeed.order_number);
                setPhoneInput(sampleSeed.customer_phone);
                void runLookup(sampleSeed.order_number, sampleSeed.customer_phone);
              }}
              className="rounded-md border border-[#E5E0D8] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#9E441E] hover:border-[#C2592B] cursor-pointer"
            >
              {t.trackOrder.demoUseBtn}
            </button>

            {latestLocalRef && (
              <button
                type="button"
                onClick={() => {
                  setOrderInput(latestLocalRef.order_number);
                  setPhoneInput(latestLocalRef.customer_phone);
                  void runLookup(
                    latestLocalRef.order_number,
                    latestLocalRef.customer_phone
                  );
                }}
                className="rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-2.5 py-1 text-[11px] font-semibold text-[#9E441E] hover:border-[#C2592B] cursor-pointer"
              >
                {t.trackOrder.recentOrderBtn}
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {errorMsg}
          </div>
        )}
      </div>

      {/* Matched Order Result */}
      {matchedOrder && (
        <div className="rounded-lg border border-[#E5E0D8] bg-white p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E]">
                {t.orderSuccess.orderIdLabel}
              </p>
              <h2 className="text-lg font-bold text-[#1C1917] tabular-nums">
                {matchedOrder.order_number}
              </h2>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-3 py-1 text-xs font-semibold text-[#9E441E]">
              {t.trackOrder.paymentBadges[matchedOrder.payment_verification_status]}
            </span>
          </div>

          {/* Visual Status Stepper or Cancelled Banner */}
          {matchedOrder.status === "cancelled" ? (
            <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
              <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <p className="text-sm font-bold">{t.trackOrder.steps.cancelled}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              {ORDER_STEP_SEQUENCE.map((stepKey, idx) => {
                const isCompleted = idx <= activeStepIdx;
                const isCurrent = idx === activeStepIdx;
                return (
                  <div
                    key={stepKey}
                    className={`flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 rounded-lg border p-3 ${
                      isCurrent
                        ? "border-[#C2592B] bg-[#F7EBE4]/60"
                        : isCompleted
                          ? "border-[#1C1917]/25 bg-[#FAF9F7]"
                          : "border-[#E5E0D8] bg-white opacity-60"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                        isCurrent
                          ? "bg-[#C2592B] text-white"
                          : isCompleted
                            ? "bg-[#1C1917] text-white"
                            : "bg-[#F6F4F0] text-[#6B655E]"
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : stepKey === "shipped" ? (
                        <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        isCurrent ? "text-[#9E441E]" : "text-[#1C1917]"
                      }`}
                    >
                      {t.trackOrder.steps[stepKey]}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Items & Delivery Breakdown */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <div className="md:col-span-7 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                {t.trackOrder.orderSummary}
              </h3>
              <ul className="divide-y divide-[#E5E0D8] rounded-lg border border-[#E5E0D8]">
                {matchedOrder.items.map((item) => {
                  const name =
                    lang === "bn" && item.product_name_bn
                      ? item.product_name_bn
                      : item.product_name;
                  const qtyStr =
                    lang === "bn"
                      ? toBengaliDigits(item.quantity)
                      : String(item.quantity);
                  return (
                    <li key={item.id} className="flex items-center gap-3 p-3">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded border border-[#E5E0D8] bg-[#FAF9F7] p-1">
                        <Image
                          src={
                            item.product_image ??
                            "/images/products/detail-retail-box.svg"
                          }
                          alt={name}
                          width={48}
                          height={48}
                          unoptimized
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#1C1917]">
                          {name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#6B655E]">
                          {item.variant_label} • {t.checkout.qtyShort}: {qtyStr}
                        </p>
                      </div>
                      <BdtPrice
                        amount={item.line_total}
                        className="text-xs sm:text-sm font-bold text-[#1C1917] shrink-0"
                      />
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="md:col-span-5 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                {t.trackOrder.deliveryDetails}
              </h3>
              <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-4 space-y-2 text-xs">
                <p className="font-bold text-[#1C1917]">
                  {matchedOrder.customer_name}
                </p>
                <p className="text-[#6B655E] tabular-nums">
                  {matchedOrder.customer_phone}
                </p>
                <p className="text-[#6B655E]">{matchedOrder.shipping_address}</p>
                <div className="border-t border-[#E5E0D8] pt-2 space-y-1">
                  <div className="flex justify-between font-bold text-[#1C1917]">
                    <span>{t.orderSuccess.grandTotal}</span>
                    <BdtPrice amount={matchedOrder.grand_total} />
                  </div>
                  {matchedOrder.advance_paid > 0 && (
                    <div className="flex justify-between text-[#9E441E]">
                      <span>{t.orderSuccess.advancePaid}</span>
                      <BdtPrice amount={matchedOrder.advance_paid} />
                    </div>
                  )}
                  <div className="flex justify-between font-semibold text-[#1C1917]">
                    <span>{t.orderSuccess.dueOnDelivery}</span>
                    <BdtPrice amount={matchedOrder.due_on_delivery} />
                  </div>
                </div>
                <div className="pt-2">
                  <Link
                    href={`/order-success/${matchedOrder.order_number}`}
                    className="text-xs font-semibold text-[#C2592B] hover:underline"
                  >
                    {t.orderSuccess.orderIdLabel}: {matchedOrder.order_number} →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
