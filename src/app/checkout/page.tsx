import { Suspense } from "react";
import { connection } from "next/server";
import { fetchStoreSettings } from "@/lib/dataService";
import { CheckoutView } from "@/components/checkout/CheckoutView";

async function LiveCheckout() {
  await connection();
  const settings = await fetchStoreSettings();
  return <CheckoutView storeSettings={settings} />;
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutView />}>
      <LiveCheckout />
    </Suspense>
  );
}
