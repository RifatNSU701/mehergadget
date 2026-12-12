"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Menu,
  MessageSquareQuote,
  Package,
  Settings,
  ShoppingBag,
  TicketPercent,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { AdminSignOutButton } from "@/components/admin/AdminSignOutButton";

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/coupons", label: "Coupons", icon: TicketPercent },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquareQuote },
  { href: "/admin/banners", label: "Banners", icon: ImageIcon },
  { href: "/admin/catalog", label: "Categories & Brands", icon: Layers },
  { href: "/admin/settings", label: "Store Settings", icon: Settings },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);

  useEffect(() => {
    if (pathname === "/admin/login") return;
    let cancelled = false;

    const loadPendingCount = () => {
      void fetch("/api/admin/orders?summary=pending", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { pendingCount?: number } | null) => {
          if (!cancelled && typeof data?.pendingCount === "number") {
            setPendingOrdersCount(data.pendingCount);
          }
        })
        .catch(() => {});
    };

    loadPendingCount();
    const interval = window.setInterval(loadPendingCount, 45000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  // Login screen renders standalone without admin sidebar
  if (pathname === "/admin/login") {
    return <div className="min-h-screen bg-[#F6F4F0]">{children}</div>;
  }

  const isLinkActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Admin navigation" className="space-y-1">
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isLinkActive(item.href, "exact" in item && item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center justify-between gap-2 rounded-md px-3 py-2.5 text-xs font-semibold transition-colors ${
              active
                ? "bg-[#C2592B] text-white"
                : "text-stone-300 hover:bg-[#292524] hover:text-white"
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-white" : "text-[#D97745]"
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </span>
            {item.href === "/admin/orders" && pendingOrdersCount > 0 && (
              <span
                className={`inline-flex min-w-5 shrink-0 items-center justify-center rounded-md px-1.5 py-0.5 text-[10.5px] font-bold leading-none tabular-nums ${
                  active
                    ? "bg-white text-[#C2592B]"
                    : "bg-[#C2592B] text-white"
                }`}
              >
                {pendingOrdersCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F6F4F0] lg:flex">
      {/* Desktop Fixed Left Sidebar (240px) */}
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 bg-[#1C1917] text-white border-r border-[#292524]">
        <div className="border-b border-[#292524] px-4 py-4">
          <Link href="/admin" className="inline-flex">
            <BrandLogo variant="dark-bg" compact tagline="Admin Console" priority />
          </Link>
          <p className="mt-2 text-[10.5px] font-semibold uppercase tracking-wider text-stone-400">
            Operations & Catalog
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavLinks()}
        </div>

        <div className="border-t border-[#292524] p-3 space-y-2">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[#3E3834] bg-[#292524] px-3 text-xs font-semibold text-stone-200 transition-colors hover:border-[#C2592B] hover:text-white"
          >
            <span>View Storefront</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <div className="flex justify-stretch [&>button]:w-full [&>button]:justify-center">
            <AdminSignOutButton />
          </div>
        </div>
      </aside>

      {/* Mobile Compact Dark Top Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-2 bg-[#1C1917] px-3.5 py-2.5 text-white border-b border-[#292524] lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open admin menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#3E3834] bg-[#292524] text-stone-100 cursor-pointer"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <Link href="/admin" className="min-w-0">
          <BrandLogo variant="dark-bg" compact priority />
        </Link>

        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View Storefront"
          className="inline-flex h-9 items-center gap-1 rounded-md border border-[#3E3834] bg-[#292524] px-2.5 text-[11px] font-semibold text-stone-200"
        >
          <span>Store</span>
          <ExternalLink className="h-3 w-3 text-[#D97745]" aria-hidden="true" />
        </Link>
      </header>

      {/* Mobile Slide-Over Admin Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          drawerOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!drawerOpen}
      >
        <div
          onClick={() => setDrawerOpen(false)}
          className="absolute inset-0 bg-[#1C1917]/60"
        />
        <aside
          className={`relative flex h-full w-72 max-w-[85vw] flex-col bg-[#1C1917] text-white border-r border-[#292524] transition-transform duration-200 ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#292524] px-4 py-3.5">
            <BrandLogo variant="dark-bg" compact />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close admin menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#3E3834] text-stone-300 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-4">
            {renderNavLinks(() => setDrawerOpen(false))}
          </div>

          <div className="border-t border-[#292524] p-3 space-y-2">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setDrawerOpen(false)}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[#3E3834] bg-[#292524] px-3 text-xs font-semibold text-stone-200"
            >
              <span>View Storefront</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <div className="flex justify-stretch [&>button]:w-full [&>button]:justify-center">
              <AdminSignOutButton />
            </div>
          </div>
        </aside>
      </div>

      {/* Main Content Workspace */}
      <div className="min-w-0 flex-1 lg:pl-60">
        <div className="mx-auto max-w-6xl px-3.5 py-5 sm:px-6 sm:py-7">
          {children}
        </div>
      </div>
    </div>
  );
}
