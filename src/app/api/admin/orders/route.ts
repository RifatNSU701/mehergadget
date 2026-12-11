import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

export async function GET(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  if (searchParams.get("summary") === "pending") {
    const { count, error } = await guard.admin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("order_status", "pending");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ pendingCount: count ?? 0 });
  }

  const { data, error } = await guard.admin
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ orders: data ?? [] });
}
