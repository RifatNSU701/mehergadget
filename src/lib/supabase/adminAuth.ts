import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAdminAllowlistEmails } from "@/lib/supabase/config";

export async function isAuthorizedAdmin(
  userId: string,
  email?: string | null
): Promise<boolean> {
  const normalizedEmail = (email ?? "").trim().toLowerCase();
  const allowlist = getAdminAllowlistEmails();

  const admin = createAdminSupabaseClient();
  if (admin) {
    try {
      const { data } = await admin
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (data?.user_id) {
        return true;
      }

      if (normalizedEmail && allowlist.includes(normalizedEmail)) {
        return true;
      }

      return false;
    } catch {
      // Fallback to allowlist if table not yet created
    }
  }

  return Boolean(normalizedEmail && allowlist.includes(normalizedEmail));
}
