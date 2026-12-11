import { Suspense } from "react";
import { connection } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { HeroBannerRecord } from "@/types/store";
import { AdminBannersManager } from "@/components/admin/AdminBannersManager";

async function AdminBannersLoader() {
  await connection();
  const admin = createAdminSupabaseClient();

  let banners: HeroBannerRecord[] = [];
  if (admin) {
    const { data } = await admin
      .from("hero_banners")
      .select("*")
      .order("sort_order", { ascending: true });
    banners = (data ?? []) as HeroBannerRecord[];
  }

  return <AdminBannersManager initialBanners={banners} />;
}

export default function AdminBannersPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">Loading banners...</div>
      }
    >
      <AdminBannersLoader />
    </Suspense>
  );
}
