import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { fetchStoreSettings } from "@/lib/dataService";
import { PolicyPageView } from "@/components/info/PolicyPageView";

export const metadata: Metadata = {
  title: "COD & Delivery Info",
  description:
    "Inside Dhaka and nationwide 64-district Cash on Delivery charges, dispatch times, and Steadfast/Pathao courier coverage.",
};

async function LiveDeliveryInfoPage() {
  await connection();
  const settings = await fetchStoreSettings();
  return <PolicyPageView topic="deliveryInfo" storeSettings={settings} />;
}

export default function DeliveryInfoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6B655E]">
          Loading...
        </div>
      }
    >
      <LiveDeliveryInfoPage />
    </Suspense>
  );
}
