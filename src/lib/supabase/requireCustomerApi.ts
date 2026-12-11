import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type RequireCustomerResult =
  | {
      ok: true;
      user: User;
      admin: SupabaseClient;
    }
  | {
      ok: false;
      response: NextResponse;
    };

export async function requireCustomerApi(): Promise<RequireCustomerResult> {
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

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase admin client is not configured." },
        { status: 503 }
      ),
    };
  }

  return { ok: true, user, admin };
}
