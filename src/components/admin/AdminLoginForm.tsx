"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Lock, Mail, ShieldAlert } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/BrandLogo";

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const unauthorizedParam = searchParams.get("error") === "unauthorized";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(
    unauthorizedParam
      ? "This account is not authorized to access the MeherGadget Admin Console."
      : null
  );
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading) return;

    setErrorMsg(null);
    setIsLoading(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setErrorMsg(error?.message || "Invalid email or password.");
        return;
      }

      const verifyRes = await fetch("/api/admin/verify", { method: "POST" });
      const verifyBody = (await verifyRes.json()) as {
        authorized?: boolean;
        error?: string;
      };

      if (!verifyRes.ok || !verifyBody.authorized) {
        await supabase.auth.signOut();
        setErrorMsg(
          verifyBody.error ||
            "Access denied. This account is not listed in admin_users."
        );
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not connect to authentication service."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-10">
      <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        {/* Matte Warm Espresso Header */}
        <div className="bg-[#1C1917] px-6 py-5 text-white">
          <BrandLogo variant="dark-bg" compact priority />
          <h1 className="mt-4 text-lg font-bold tracking-tight">
            Admin Console Login
          </h1>
          <p className="mt-0.5 text-xs text-stone-300">
            Authorized MeherGadget staff & store administrators only.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              Admin Email
            </label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                aria-hidden="true"
              />
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@mehergadget.com.bd"
                className="min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                aria-hidden="true"
              />
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-[44px] w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#C2592B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#9E441E] active:bg-[#853817] disabled:opacity-60 cursor-pointer"
          >
            {isLoading && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{isLoading ? "Signing in..." : "Sign In to Admin"}</span>
          </button>

          <div className="border-t border-[#E5E0D8] pt-3 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B655E] hover:text-[#C2592B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to MeherGadget Storefront</span>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
