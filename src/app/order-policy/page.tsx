import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { fetchStoreSettings } from "@/lib/dataService";
import { PolicyPageView } from "@/components/info/PolicyPageView";

export const metadata: Metadata = {
  title: "Order Policy",
  description:
    "Cash on Delivery confirmation, manual bKash/Nagad verification, and order cancellation terms at MeherGadget.",
};

async function LiveOrderPolicyPage() {
  await connection();
  const settings = await fetchStoreSettings();
  return <PolicyPageView topic="orderPolicy" storeSettings={settings} />;
}

export default function OrderPolicyPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6B655E]">
          Loading...
        </div>
      }
    >
      <LiveOrderPolicyPage />
    </Suspense>
  );
}
