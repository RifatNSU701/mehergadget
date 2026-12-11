import { Suspense } from "react";
import { OrderSuccessView } from "@/components/order/OrderSuccessView";

async function OrderSuccessResolver({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  return <OrderSuccessView orderNumber={orderNumber} />;
}

export default function OrderSuccessPage({
  params,
}: PageProps<"/order-success/[orderNumber]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#6B655E]">
          Loading order receipt...
        </div>
      }
    >
      <OrderSuccessResolver params={params} />
    </Suspense>
  );
}
