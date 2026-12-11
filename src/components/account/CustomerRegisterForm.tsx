"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
  UserPlus,
} from "lucide-react";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/phone";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export function CustomerRegisterForm() {
  const router = useRouter();
  const { t } = useLanguage();
  const { refreshProfile } = useCustomerAuth();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading) return;

    setErrorMsg(null);
    setSuccessNotice(null);

    if (fullName.trim().length < 2) {
      setErrorMsg(t.account.errors.nameRequired);
      return;
    }
    if (!isValidBdPhone(phone)) {
      setErrorMsg(t.account.errors.phoneInvalid);
      return;
    }
    if (!email.includes("@")) {
      setErrorMsg(t.account.errors.emailInvalid);
      return;
    }
    if (password.length < 6) {
      setErrorMsg(t.account.errors.passwordMin);
      return;
    }

    setIsLoading(true);
    try {
      const normalizedPhone = normalizeBdPhone(phone);
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: normalizedPhone,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (data.user) {
        const syncRes = await fetch("/api/account/sync-profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: data.user.id,
            email: email.trim(),
            fullName: fullName.trim(),
            phone: normalizedPhone,
          }),
        });

        if (!syncRes.ok) {
          const syncErr = (await syncRes.json()) as { error?: string };
          if (syncErr.error) {
            setErrorMsg(syncErr.error);
            return;
          }
        }
      }

      if (data.session) {
        await refreshProfile();
        router.replace("/account");
        router.refresh();
      } else {
        setSuccessNotice(t.account.emailCheckNotice);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not create account."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-14">
      <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        <div className="bg-[#1C1917] px-6 py-5 text-white">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#C2592B]/40 bg-[#292524] text-[#D97745]">
            <UserPlus className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-lg font-bold tracking-tight">
            {t.account.registerTitle}
          </h1>
          <p className="mt-1 text-xs text-stone-300">
            {t.account.registerSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          {successNotice && (
            <div className="flex items-start gap-2 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-3 py-2.5 text-xs font-medium text-[#9E441E]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p>{successNotice}</p>
                <Link
                  href="/account/login"
                  className="mt-1 inline-block font-bold underline"
                >
                  {t.account.signInBtn} →
                </Link>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="reg-name"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              {t.account.fullNameLabel} *
            </label>
            <div className="relative mt-1.5">
              <User
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                aria-hidden="true"
              />
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.account.fullNamePlaceholder}
                className="min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-9 pr-3 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-phone"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              {t.account.phoneLabel} *
            </label>
            <div className="relative mt-1.5">
              <Phone
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                aria-hidden="true"
              />
              <input
                id="reg-phone"
                type="tel"
                inputMode="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t.account.phonePlaceholder}
                className="min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-9 pr-3 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#6B655E]">
              {t.account.phoneHint}
            </p>
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              {t.account.emailLabel} *
            </label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                aria-hidden="true"
              />
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.account.emailPlaceholder}
                className="min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-9 pr-3 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              {t.account.passwordLabel} *
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                aria-hidden="true"
              />
              <input
                id="reg-password"
                type="password"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.account.passwordPlaceholder}
                className="min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-9 pr-3 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#C2592B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#9E441E] disabled:opacity-60 cursor-pointer"
          >
            {isLoading && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {isLoading
                ? t.account.creatingAccountBtn
                : t.account.createAccountBtn}
            </span>
          </button>

          <div className="space-y-2 border-t border-[#E5E0D8] pt-4 text-center text-xs">
            <p className="text-[#6B655E]">
              {t.account.hasAccountPrompt}{" "}
              <Link
                href="/account/login"
                className="font-semibold text-[#C2592B] hover:underline"
              >
                {t.account.signInLink}
              </Link>
            </p>
            <Link
              href="/checkout"
              className="block font-medium text-[#6B655E] hover:text-[#1C1917]"
            >
              {t.account.guestCheckoutLink} →
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
