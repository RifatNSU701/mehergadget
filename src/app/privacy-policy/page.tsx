import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { fetchStoreSettings } from "@/lib/dataService";
import { PolicyPageView } from "@/components/info/PolicyPageView";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How MeherGadget handles guest checkout records, mobile order tracking, and optional customer accounts.",
};

async function LivePrivacyPolicyPage() {
  await connection();
  const settings = await fetchStoreSettings();
  return <PolicyPageView topic="privacyPolicy" storeSettings={settings} />;
}

export default function PrivacyPolicyPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6B655E]">
          Loading...
        </div>
      }
    >
      <LivePrivacyPolicyPage />
    </Suspense>
  );
}
