import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Package,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AdminSignOutButton } from "@/components/admin/AdminSignOutButton";

async function AdminDashboardContent() {
  await connection();

  const sessionClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = (await sessionClient?.auth.getUser()) ?? { data: { user: null } };

  const admin = createAdminSupabaseClient();

  let totalProducts = 0;
  let totalOrders = 0;
  let pendingOrders = 0;
  let totalCustomers = 0;

  if (admin) {
    const [prodRes, ordRes, pendRes, custRes] = await Promise.all([
      admin.from("products").select("id", { count: "exact", head: true }),
      admin.from("orders").select("id", { count: "exact", head: true }),
      admin
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("order_status", "pending"),
      admin.from("customers").select("id", { count: "exact", head: true }),
    ]);

    totalProducts = prodRes.count ?? 0;
    totalOrders = ordRes.count ?? 0;
    pendingOrders = pendRes.count ?? 0;
    totalCustomers = custRes.count ?? 0;
  }

  const statCards = [
    {
      label: "Total Products",
      value: totalProducts,
      icon: Package,
      note: "Live in Supabase catalog",
    },
    {
      label: "Total Orders",
      value: totalOrders,
      icon: ShoppingBag,
      note: "All-time guest & repeat orders",
    },
    {
      label: "Pending Orders",
      value: pendingOrders,
      icon: Clock,
      note: "Awaiting confirmation / TrxID check",
    },
    {
      label: "Total Customers",
      value: totalCustomers,
      icon: Users,
      note: "Verified Bangladeshi phone records",
    },
  ];

  const modules = [
    {
      title: "Products & Variants",
      desc: "Add/edit gadgets, multi-image galleries, SKU stock, and specification tables.",
      icon: Package,
      phase: "Phase 6",
    },
    {
      title: "Orders & Payment Verification",
      desc: "Confirm COD parcels, verify manual bKash/Nagad TrxIDs, and update shipping status.",
      icon: ShoppingBag,
      phase: "Phase 6",
    },
    {
      title: "Customer Directory & Blocking",
      desc: "Inspect customer lifetime spend, order history, and block abusive phone numbers.",
      icon: Users,
      phase: "Phase 6",
    },
    {
      title: "Hero Banners & Promos",
      desc: "Manage homepage slider photos, promo cards, and flash deal banners.",
      icon: ImageIcon,
      phase: "Phase 6",
    },
    {
      title: "Store Settings",
      desc: "Update hotline, Dhaka/nationwide delivery fees, and bKash/Nagad numbers.",
      icon: Settings,
      phase: "Phase 6",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-8 space-y-6">
      {/* Top Admin Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#292524] bg-[#1C1917] p-5 text-white">
        <div>
          <span className="inline-flex items-center rounded border border-[#C2592B]/40 bg-[#C2592B]/20 px-2 py-0.5 text-[11px] font-semibold text-[#F4B89A]">
            Protected Admin Gateway
          </span>
          <h1 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight">
            MeherGadget Operations Console
          </h1>
          <p className="mt-0.5 text-xs text-stone-300">
            Signed in as <span className="font-semibold text-white">{user?.email ?? "Admin"}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#3E3834] bg-[#292524] px-3 text-xs font-semibold text-stone-200 hover:border-[#C2592B] hover:text-white"
          >
            <span>View Storefront</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <AdminSignOutButton />
        </div>
      </div>

      {/* Live Supabase KPI Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#6B655E]">
                  {card.label}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#C2592B]/20 bg-[#F7EBE4] text-[#9E441E]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 text-2xl sm:text-3xl font-bold text-[#1C1917] tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-[#6B655E]">{card.note}</p>
            </div>
          );
        })}
      </div>

      {/* Phase 6 Module Navigation Placeholders */}
      <div className="rounded-lg border border-[#E5E0D8] bg-white p-5 sm:p-6">
        <div className="border-b border-[#E5E0D8] pb-3.5">
          <h2 className="text-base font-bold text-[#1C1917]">
            Admin Management Modules
          </h2>
          <p className="mt-0.5 text-xs text-[#6B655E]">
            CRUD editors and live operational workflows are scheduled for Phase 6.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                className="flex flex-col justify-between rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#1C1917] text-[#D97745]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="rounded border border-[#C2592B]/20 bg-[#F7EBE4] px-2 py-0.5 text-[10px] font-semibold text-[#9E441E]">
                      {mod.phase}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-[#1C1917]">
                    {mod.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B655E]">
                    {mod.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6B655E]">
          Loading admin console...
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
