import { Suspense } from "react";
import { TrackOrderView } from "@/components/order/TrackOrderView";

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-[#6B655E]">
          Loading order tracker...
        </div>
      }
    >
      <TrackOrderView />
    </Suspense>
  );
}
