"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

interface ResetPasswordFormProps {
  hasSession: boolean;
}

export function ResetPasswordForm({ hasSession }: ResetPasswordFormProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const { refreshProfile } = useCustomerAuth();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading) return;

    setErrorMsg(null);
    if (newPassword.length < 6) {
      setErrorMsg(t.account.passwordTooShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(t.account.passwordMismatch);
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      await refreshProfile();
      router.replace("/account?reset=success");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not update password."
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
            <Lock className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-lg font-bold tracking-tight">
            {hasSession ? t.account.resetTitle : t.account.resetExpiredTitle}
          </h1>
          <p className="mt-1 text-xs text-stone-300">
            {hasSession ? t.account.resetSubtitle : t.account.resetExpiredDesc}
          </p>
        </div>

        {!hasSession ? (
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-2.5 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] p-3.5 text-xs text-[#9E441E]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{t.account.resetExpiredDesc}</p>
            </div>
            <Link
              href="/account/forgot-password"
              className="flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#C2592B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#9E441E]"
            >
              {t.account.requestNewResetBtn}
            </Link>
            <div className="text-center">
              <Link
                href="/account/login"
                className="text-xs font-semibold text-[#6B655E] hover:text-[#1C1917]"
              >
                ← {t.account.backToLoginLink}
              </Link>
            </div>
          </div>
        ) : (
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
                htmlFor="reset-new-password"
                className="block text-xs font-semibold text-[#1C1917]"
              >
                {t.account.newPasswordLabel}
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                  aria-hidden="true"
                />
                <input
                  id="reset-new-password"
                  type={showNew ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t.account.passwordPlaceholder}
                  className="min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-9 pr-10 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={
                    showNew
                      ? t.checkout.hidePassword
                      : t.checkout.showPassword
                  }
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
                >
                  {showNew ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="block text-xs font-semibold text-[#1C1917]"
              >
                {t.account.confirmPasswordLabel}
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                  aria-hidden="true"
                />
                <input
                  id="reset-confirm-password"
                  type={showConfirm ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t.account.passwordPlaceholder}
                  className="min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-9 pr-10 text-sm text-[#1C1917] focus:border-[#C2592B] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={
                    showConfirm
                      ? t.checkout.hidePassword
                      : t.checkout.showPassword
                  }
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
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
                  ? t.account.resettingBtn
                  : t.account.resetSubmitBtn}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
