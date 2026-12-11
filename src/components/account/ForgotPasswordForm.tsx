"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound, Loader2, Mail } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { validateRealEmail } from "@/lib/emailValidation";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  const { lang, t } = useLanguage();
  const [email, setEmail] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading) return;

    setErrorMsg(null);
    const emailCheck = validateRealEmail(email, lang);
    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.error);
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.resetPasswordForEmail(emailCheck.normalized, {
        redirectTo: `${window.location.origin}/auth/callback?next=/account/reset-password`,
      });
    } catch {
      // Intentionally ignore provider failures to avoid leaking account existence
    } finally {
      setSubmitted(true);
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-14">
      <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        <div className="bg-[#1C1917] px-6 py-5 text-white">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#C2592B]/40 bg-[#292524] text-[#D97745]">
            <KeyRound className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-lg font-bold tracking-tight">
            {t.account.forgotTitle}
          </h1>
          <p className="mt-1 text-xs text-stone-300">
            {t.account.forgotSubtitle}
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

          {submitted ? (
            <div className="space-y-4 rounded-lg border border-[#C2592B]/25 bg-[#FAF9F7] p-4">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#C2592B]"
                  aria-hidden="true"
                />
                <p className="text-xs leading-relaxed text-[#1C1917]">
                  {t.account.forgotConfirmationMsg}
                </p>
              </div>
              <Link
                href="/account/login"
                className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#1C1917] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#C2592B]"
              >
                {t.account.backToLoginLink}
              </Link>
            </div>
          ) : (
            <>
              <div>
                <label
                  htmlFor="forgot-email"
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
                    id="forgot-email"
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
                    ? t.account.sendingResetLinkBtn
                    : t.account.sendResetLinkBtn}
                </span>
              </button>

              <div className="border-t border-[#E5E0D8] pt-4 text-center">
                <Link
                  href="/account/login"
                  className="text-xs font-semibold text-[#6B655E] hover:text-[#1C1917]"
                >
                  ← {t.account.backToLoginLink}
                </Link>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
