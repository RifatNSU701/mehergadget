"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export function AdminSignOutButton() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
      router.replace("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={signingOut}
      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#3E3834] bg-[#292524] px-3 text-xs font-semibold text-white transition-colors hover:border-[#C2592B] disabled:opacity-60 cursor-pointer"
    >
      <LogOut className="h-3.5 w-3.5 text-[#D97745]" aria-hidden="true" />
      <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
    </button>
  );
}
