"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Heart,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Package,
  ShoppingBag,
  User,
} from "lucide-react";
import { WishlistView } from "@/components/wishlist/WishlistView";
import {
  useCustomerAuth,
  type CustomerProfileData,
} from "@/context/CustomerAuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useHydrated } from "@/hooks/useHydrated";
import { toBengaliDigits } from "@/lib/i18n";
import { isValidBdPhone } from "@/lib/phone";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";
import type { Order } from "@/types/store";
import { BdtPrice } from "@/components/ui/BdtPrice";

interface CustomerAccountViewProps {
  initialProfile: CustomerProfileData;
  initialOrders: Order[];
}

export function CustomerAccountView({
  initialProfile,
  initialOrders,
}: CustomerAccountViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resetSuccess = searchParams.get("reset") === "success";
  const { lang, t } = useLanguage();
  const hydrated = useHydrated();
  const { refreshProfile, signOut } = useCustomerAuth();
  const cartItems = useCartStore((state) => state.items);
  const openCartDrawer = useUIStore((state) => state.openCartDrawer);

  const [activeTab, setActiveTab] = useState<
    "orders" | "wishlist" | "profile" | "cartSecurity"
  >("orders");

  // Profile form state
  const [fullName, setFullName] = useState(initialProfile.full_name);
  const [phone, setPhone] = useState(initialProfile.phone);
  const [defaultAddress, setDefaultAddress] = useState(
    initialProfile.default_address
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Orders state
  const [orders, setOrders] = useState<Order[]>(initialOrders);

  // Security state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/account/orders", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { orders?: Order[] } | null) => {
        if (data?.orders) setOrders(data.orders);
      })
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setProfileNotice(null);
    setProfileError(null);

    if (fullName.trim().length < 2) {
      setProfileError(t.account.errors.nameRequired);
      return;
    }
    if (!isValidBdPhone(phone)) {
      setProfileError(t.account.errors.phoneInvalid);
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone,
          default_address: defaultAddress.trim(),
        }),
      });
      const data = (await res.json()) as {
        profile?: CustomerProfileData;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Failed to update profile.");
      }
      await refreshProfile();
      setProfileNotice(t.account.profileSavedMsg);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Failed to save profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordNotice(null);
    setPasswordError(null);

    if (newPassword.length < 6) {
      setPasswordError(t.account.passwordTooShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t.account.passwordMismatch);
      return;
    }

    setSavingPassword(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw new Error(error.message);

      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice(t.account.passwordUpdatedMsg);
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Could not update password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/");
    router.refresh();
  };

  const activeCart = hydrated ? cartItems : [];
  const cartSubtotal = activeCart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <div className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-8 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#292524] bg-[#1C1917] p-5 text-white">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {t.account.dashboardTitle}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-stone-300">
            {fullName || initialProfile.email} • {t.account.dashboardSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#3E3834] bg-[#292524] px-3.5 text-xs font-semibold text-white hover:border-[#C2592B] cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5 text-[#D97745]" aria-hidden="true" />
          <span>{t.account.signOutBtn}</span>
        </button>
      </div>

      {resetSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.account.resetSuccessBanner}</span>
        </div>
      )}

      {/* Tabs + Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar / Mobile Tabs */}
        <aside className="lg:col-span-3">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:rounded-lg lg:border lg:border-[#E5E0D8] lg:bg-white lg:p-2.5">
            {[
              { id: "orders" as const, label: t.account.tabs.orders, icon: Package },
              { id: "wishlist" as const, label: t.account.tabs.wishlist, icon: Heart },
              { id: "profile" as const, label: t.account.tabs.profile, icon: MapPin },
              {
                id: "cartSecurity" as const,
                label: t.account.tabs.cartSecurity,
                icon: Lock,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer lg:w-full lg:border-0 ${
                    active
                      ? "border-[#C2592B] bg-[#C2592B] text-white"
                      : "border-[#E5E0D8] bg-white text-[#1C1917] hover:bg-[#FAF9F7]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Tab Panels */}
        <div className="lg:col-span-9">
          {/* 1. My Orders */}
          {activeTab === "orders" && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="rounded-lg border border-[#E5E0D8] bg-white p-8 text-center">
                  <Package
                    className="mx-auto h-8 w-8 text-[#6B655E]"
                    aria-hidden="true"
                  />
                  <h2 className="mt-3 text-base font-bold text-[#1C1917]">
                    {t.account.ordersEmptyTitle}
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-xs text-[#6B655E]">
                    {t.account.ordersEmptyDesc}
                  </p>
                  <Link
                    href="/shop"
                    className="mt-4 inline-flex h-9 items-center rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white hover:bg-[#9E441E]"
                  >
                    {t.account.browseShopBtn}
                  </Link>
                </div>
              ) : (
                orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D8] pb-3">
                      <div>
                        <p className="font-mono text-sm font-bold text-[#1C1917]">
                          {ord.order_number}
                        </p>
                        <p className="text-[11px] text-[#6B655E]">
                          {new Date(ord.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-[#C2592B]/25 bg-[#F7EBE4] px-2 py-0.5 text-[11px] font-semibold text-[#9E441E]">
                          {t.trackOrder.steps[ord.status]}
                        </span>
                        <span className="rounded border border-[#E5E0D8] bg-[#FAF9F7] px-2 py-0.5 text-[11px] font-semibold text-[#6B655E]">
                          {t.trackOrder.paymentBadges[ord.payment_verification_status]}
                        </span>
                      </div>
                    </div>

                    <ul className="divide-y divide-[#E5E0D8]">
                      {ord.items.map((item) => {
                        const itemName =
                          lang === "bn" && item.product_name_bn
                            ? item.product_name_bn
                            : item.product_name;
                        const qtyStr =
                          lang === "bn"
                            ? toBengaliDigits(item.quantity)
                            : String(item.quantity);
                        return (
                          <li
                            key={item.id}
                            className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                          >
                            <div className="h-11 w-11 shrink-0 overflow-hidden rounded border border-[#E5E0D8] bg-[#FAF9F7] p-1">
                              <Image
                                src={
                                  item.product_image ||
                                  "/images/products/detail-retail-box.svg"
                                }
                                alt={itemName}
                                width={44}
                                height={44}
                                unoptimized
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-[#1C1917]">
                                {itemName}
                              </p>
                              <p className="truncate text-[11px] text-[#6B655E]">
                                {item.variant_label} • {t.checkout.qtyShort}:{" "}
                                {qtyStr}
                              </p>
                            </div>
                            <BdtPrice
                              amount={item.line_total}
                              className="text-xs font-bold text-[#1C1917] shrink-0"
                            />
                          </li>
                        );
                      })}
                    </ul>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E0D8] pt-3">
                      <div className="text-xs">
                        <span className="text-[#6B655E]">
                          {t.orderSuccess.grandTotal}:{" "}
                        </span>
                        <BdtPrice
                          amount={ord.grand_total}
                          className="font-bold text-[#1C1917]"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/order-success/${ord.order_number}`}
                          className="inline-flex h-8 items-center rounded border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B]"
                        >
                          {t.account.viewReceiptBtn}
                        </Link>
                        <Link
                          href={`/track-order?order=${encodeURIComponent(ord.order_number)}&phone=${encodeURIComponent(ord.customer_phone)}`}
                          className="inline-flex h-8 items-center rounded bg-[#1C1917] px-3 text-xs font-semibold text-white hover:bg-[#C2592B]"
                        >
                          {t.account.trackBtn}
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 1b. My Wishlist */}
          {activeTab === "wishlist" && <WishlistView embedded />}

          {/* 2. My Profile & Address */}
          {activeTab === "profile" && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-lg border border-[#E5E0D8] bg-white p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-[#E5E0D8] pb-3">
                <User className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#1C1917]">
                  {t.account.profileTitle}
                </h2>
              </div>

              {profileNotice && (
                <div className="flex items-center gap-2 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-3.5 py-2.5 text-xs font-semibold text-[#9E441E]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{profileNotice}</span>
                </div>
              )}

              {profileError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {profileError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1917]">
                    {t.account.fullNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1917]">
                    {t.account.phoneLabel}
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1C1917]">
                    {t.account.emailLabel}
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={initialProfile.email}
                    className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#F6F4F0] px-3 text-sm text-[#6B655E]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1C1917]">
                    {t.account.defaultAddressLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={defaultAddress}
                    onChange={(e) => setDefaultAddress(e.target.value)}
                    placeholder={t.account.defaultAddressPlaceholder}
                    className="mt-1.5 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#C2592B] px-5 text-sm font-semibold text-white hover:bg-[#9E441E] disabled:opacity-60 cursor-pointer"
              >
                {savingProfile && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {savingProfile
                    ? t.account.savingProfileBtn
                    : t.account.saveProfileBtn}
                </span>
              </button>
            </form>
          )}

          {/* 3. Saved Cart & Security */}
          {activeTab === "cartSecurity" && (
            <div className="space-y-5">
              {/* Synced Cart Summary */}
              <div className="rounded-lg border border-[#E5E0D8] bg-white p-5 sm:p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag
                    className="h-4 w-4 text-[#C2592B]"
                    aria-hidden="true"
                  />
                  <h2 className="text-sm font-bold text-[#1C1917]">
                    {t.account.savedCartTitle}
                  </h2>
                </div>
                <p className="text-xs text-[#6B655E]">
                  {t.account.savedCartDesc}
                </p>

                {activeCart.length === 0 ? (
                  <p className="rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3 text-xs text-[#6B655E]">
                    {t.account.emptyCartText}
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3.5">
                    <div className="text-xs">
                      <span className="font-bold text-[#1C1917]">
                        {lang === "bn"
                          ? toBengaliDigits(
                              activeCart.reduce((s, i) => s + i.quantity, 0)
                            )
                          : activeCart.reduce((s, i) => s + i.quantity, 0)}{" "}
                        {t.cartDrawer.itemsCount}
                      </span>
                      <span className="mx-2 text-[#6B655E]">•</span>
                      <BdtPrice
                        amount={cartSubtotal}
                        className="font-bold text-[#1C1917]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={openCartDrawer}
                        className="h-9 rounded-md border border-[#E5E0D8] bg-white px-3 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
                      >
                        {t.account.openCartBtn}
                      </button>
                      <Link
                        href="/checkout"
                        className="inline-flex h-9 items-center rounded-md bg-[#C2592B] px-3.5 text-xs font-semibold text-white hover:bg-[#9E441E]"
                      >
                        {t.account.checkoutNowBtn}
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Change Password */}
              <form
                onSubmit={handleChangePassword}
                className="rounded-lg border border-[#E5E0D8] bg-white p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center gap-2 border-b border-[#E5E0D8] pb-3">
                  <Lock className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-[#1C1917]">
                    {t.account.securityTitle}
                  </h2>
                </div>

                {passwordNotice && (
                  <div className="rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-3.5 py-2.5 text-xs font-semibold text-[#9E441E]">
                    {passwordNotice}
                  </div>
                )}
                {passwordError && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                    {passwordError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917]">
                      {t.account.newPasswordLabel}
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917]">
                      {t.account.confirmPasswordLabel}
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1C1917] px-4 text-xs font-semibold text-white hover:bg-[#C2592B] disabled:opacity-60 cursor-pointer"
                >
                  {savingPassword && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  )}
                  <span>{t.account.updatePasswordBtn}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
