import { Suspense } from "react";
import { connection } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  AdminReviewsManager,
  type AdminReviewRow,
} from "@/components/admin/AdminReviewsManager";

async function AdminReviewsLoader() {
  await connection();
  const admin = createAdminSupabaseClient();
  let reviews: AdminReviewRow[] = [];
  if (admin) {
    const { data } = await admin
      .from("product_reviews")
      .select("*, products(name_en, slug)")
      .order("created_at", { ascending: false });
    reviews = (data ?? []) as AdminReviewRow[];
  }
  return <AdminReviewsManager initialReviews={reviews} />;
}

export default function AdminReviewsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">Loading reviews...</div>
      }
    >
      <AdminReviewsLoader />
    </Suspense>
  );
}
