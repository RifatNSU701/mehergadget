import { Suspense } from "react";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "@/components/account/ResetPasswordForm";

async function ResetPasswordLoader() {
  await connection();
  const sessionClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = (await sessionClient?.auth.getUser()) ?? { data: { user: null } };

  return <ResetPasswordForm hasSession={Boolean(user)} />;
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-12 text-center text-sm text-[#6B655E]">
          Loading...
        </div>
      }
    >
      <ResetPasswordLoader />
    </Suspense>
  );
}
