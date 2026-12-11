import { Suspense } from "react";
import { CustomerLoginForm } from "@/components/account/CustomerLoginForm";

export default function CustomerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-12 text-center text-sm text-[#6B655E]">
          Loading sign in...
        </div>
      }
    >
      <CustomerLoginForm />
    </Suspense>
  );
}
