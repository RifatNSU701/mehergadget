import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isAuthorizedAdmin } from "@/lib/supabase/adminAuth";

export async function POST() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { authorized: false, error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json(
      { authorized: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const authorized = await isAuthorizedAdmin(user.id, user.email);
  if (!authorized) {
    return NextResponse.json(
      {
        authorized: false,
        error: "Your account does not have MeherGadget admin access.",
      },
      { status: 403 }
    );
  }

  return NextResponse.json({
    authorized: true,
    email: user.email,
  });
}
