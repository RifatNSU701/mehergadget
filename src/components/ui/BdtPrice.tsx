"use client";

import { useLanguage } from "@/context/LanguageContext";
import { formatBDTNumber } from "@/lib/i18n";

interface BdtPriceProps {
  amount: number;
  className?: string;
  symbolClassName?: string;
}

/**
 * Renders Bangladeshi Taka (BDT) amounts with Hind Siliguri for the `৳` glyph
 * and crisp tabular spacing across both English and Bangla locales.
 */
export function BdtPrice({ amount, className = "", symbolClassName = "" }: BdtPriceProps) {
  const { lang } = useLanguage();
  const isNegative = amount < 0;
  const formattedNumber = formatBDTNumber(Math.abs(amount), lang);

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`}>
      {isNegative && <span>-</span>}
      <span className={`font-bangla font-normal mr-0.5 leading-none ${symbolClassName}`}>
        ৳
      </span>
      <span>{formattedNumber}</span>
    </span>
  );
}
