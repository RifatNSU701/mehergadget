import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { fetchStoreSettings } from "@/lib/dataService";
import { PolicyPageView } from "@/components/info/PolicyPageView";

export const metadata: Metadata = {
  title: "About MeherGadget",
  description:
    "100% authentic smartphones, tablets, smartwatches, and verified pre-owned devices from our Dhanmondi flagship showroom and online store.",
};

async function LiveAboutPage() {
  await connection();
  const settings = await fetchStoreSettings();
  return <PolicyPageView topic="about" storeSettings={settings} />;
}

export default function AboutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6B655E]">
          Loading...
        </div>
      }
    >
      <LiveAboutPage />
    </Suspense>
  );
}
