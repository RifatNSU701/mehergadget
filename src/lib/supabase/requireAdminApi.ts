import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isAuthorizedAdmin } from "@/lib/supabase/adminAuth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type RequireAdminResult =
  | {
      ok: true;
      admin: SupabaseClient;
      user: User;
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Verifies the authenticated Supabase session cookie AND confirms admin membership
 * before allowing privileged Route Handler mutations via the service-role client.
 */
export async function requireAdminApi(): Promise<RequireAdminResult> {
  const sessionClient = await createServerSupabaseClient();
  if (!sessionClient) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase auth is not configured." },
        { status: 503 }
      ),
    };
  }

  const {
    data: { user },
    error,
  } = await sessionClient.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  const authorized = await isAuthorizedAdmin(user.id, user.email);
  if (!authorized) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Admin privileges required." },
        { status: 403 }
      ),
    };
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase admin service key is not configured." },
        { status: 503 }
      ),
    };
  }

  return { ok: true, admin, user };
}
