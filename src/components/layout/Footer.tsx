"use client";

import Link from "next/link";
import { Clock, Mail, MapPin, Phone, ShieldCheck, Truck, Wallet } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { BrandLogo } from "@/components/layout/BrandLogo";

export function Footer() {
  const { t } = useLanguage();
  const currentYear = 2026;

  return (
    <footer className="border-t border-[#E5E0D8] bg-white text-[#1C1917]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand Bio */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex">
              <BrandLogo variant="light-bg" compact />
            </Link>
            <p className="text-sm leading-relaxed text-[#6B655E]">{t.footer.bio}</p>
            <div className="inline-flex items-center gap-2 rounded-md border border-[#C2592B]/20 bg-[#F7EBE4] px-3 py-1 text-xs font-medium text-[#9E441E]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.footer.badges.warranty}</span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
              {t.footer.quickLinksTitle}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#6B655E]">
              <li>
                <Link href="/shop" className="transition-colors hover:text-[#C2592B]">
                  {t.footer.quickLinks.allProducts}
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="transition-colors hover:text-[#C2592B]">
                  {t.footer.quickLinks.trackOrder}
                </Link>
              </li>
              <li>
                <Link href="/#flash-deals" className="transition-colors hover:text-[#C2592B]">
                  {t.footer.quickLinks.offers}
                </Link>
              </li>
              <li>
                <Link href="/category/pre-owned" className="transition-colors hover:text-[#C2592B]">
                  {t.footer.quickLinks.preOwned}
                </Link>
              </li>
              <li>
                <Link href="/" className="transition-colors hover:text-[#C2592B]">
                  {t.footer.quickLinks.aboutUs}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Policies */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
              {t.footer.policiesTitle}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#6B655E]">
              <li>
                <Link href="/#storefront-policy" className="transition-colors hover:text-[#C2592B]">
                  {t.footer.policies.orderPolicy}
                </Link>
              </li>
              <li>
                <Link href="/#storefront-policy" className="transition-colors hover:text-[#C2592B]">
                  {t.footer.policies.returnWarranty}
                </Link>
              </li>
              <li>
                <Link href="/#storefront-policy" className="transition-colors hover:text-[#C2592B]">
                  {t.footer.policies.codDelivery}
                </Link>
              </li>
              <li>
                <Link href="/#storefront-policy" className="transition-colors hover:text-[#C2592B]">
                  {t.footer.policies.privacyPolicy}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Showroom */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
              {t.footer.contactTitle}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-[#6B655E]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C2592B]" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#1C1917]">{t.footer.showroomLabel}</p>
                  <p className="mt-0.5">{t.footer.showroomAddress}</p>
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#C2592B]" aria-hidden="true" />
                <a href="tel:+8801700000000" className="hover:text-[#C2592B]">
                  {t.utility.hotlineNumber}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#C2592B]" aria-hidden="true" />
                <a href={`mailto:${t.footer.emailValue}`} className="hover:text-[#C2592B] break-all">
                  {t.footer.emailValue}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#C2592B]" aria-hidden="true" />
                <span>{t.footer.hoursValue}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Trust & Copyright Strip */}
        <div className="mt-10 flex flex-col gap-4 border-t border-[#E5E0D8] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium text-[#6B655E]">
              {t.footer.paymentsTitle}:
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#1C1917]">
              <Truck className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
              {t.footer.badges.cod}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 py-1 text-xs font-semibold text-[#D12053]">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              {t.footer.badges.bkash}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 py-1 text-xs font-semibold text-[#9E441E]">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              {t.footer.badges.nagad}
            </span>
          </div>

          <p className="text-xs text-[#6B655E]">
            © {currentYear} {t.footer.copyright} · {t.footer.builtForBd}
          </p>
        </div>
      </div>
    </footer>
  );
}
