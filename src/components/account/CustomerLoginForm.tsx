"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock, Mail, User } from "lucide-react";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export function CustomerLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/account";

  const { t } = useLanguage();
  const { refreshProfile } = useCustomerAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading) return;

    setErrorMsg(null);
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
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      await refreshProfile();
      router.replace(redirectTo.startsWith("/") ? redirectTo : "/account");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not sign in right now."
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
            <User className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-lg font-bold tracking-tight">
            {t.account.loginTitle}
          </h1>
          <p className="mt-1 text-xs text-stone-300">
            {t.account.loginSubtitle}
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

          <div>
            <label
              htmlFor="cust-login-email"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              {t.account.emailLabel}
            </label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                aria-hidden="true"
              />
              <input
                id="cust-login-email"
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
              htmlFor="cust-login-password"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              {t.account.passwordLabel}
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                aria-hidden="true"
              />
              <input
                id="cust-login-password"
                type="password"
                required
                autoComplete="current-password"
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
              {isLoading ? t.account.signingInBtn : t.account.signInBtn}
            </span>
          </button>

          <div className="space-y-2 border-t border-[#E5E0D8] pt-4 text-center text-xs">
            <p className="text-[#6B655E]">
              {t.account.noAccountPrompt}{" "}
              <Link
                href="/account/register"
                className="font-semibold text-[#C2592B] hover:underline"
              >
                {t.account.createAccountLink}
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
