import { Suspense } from "react";
import { connection } from "next/server";
import { fetchStoreSettings } from "@/lib/dataService";
import { AdminSettingsForm } from "@/components/admin/AdminSettingsForm";

async function AdminSettingsLoader() {
  await connection();
  const settings = await fetchStoreSettings();
  return <AdminSettingsForm initialSettings={settings} />;
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">Loading settings...</div>
      }
    >
      <AdminSettingsLoader />
    </Suspense>
  );
}
