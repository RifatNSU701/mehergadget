import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { fetchStoreSettings } from "@/lib/dataService";
import { PolicyPageView } from "@/components/info/PolicyPageView";

export const metadata: Metadata = {
  title: "Return & Warranty Policy",
  description:
    "Official vs. Global warranty coverage, 7-day replacement guarantee, and open-box parcel inspection policy at MeherGadget.",
};

async function LiveReturnWarrantyPage() {
  await connection();
  const settings = await fetchStoreSettings();
  return <PolicyPageView topic="returnWarranty" storeSettings={settings} />;
}

export default function ReturnWarrantyPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6B655E]">
          Loading...
        </div>
      }
    >
      <LiveReturnWarrantyPage />
    </Suspense>
  );
}
