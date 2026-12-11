import { Suspense } from "react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-[#6B655E]">
          Loading admin login...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
