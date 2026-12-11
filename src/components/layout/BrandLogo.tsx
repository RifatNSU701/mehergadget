import React from "react";

interface BrandLogoProps {
  variant?: "dark-bg" | "light-bg";
  compact?: boolean;
  tagline?: string;
}

export function BrandLogo({
  variant = "dark-bg",
  compact = false,
  tagline,
}: BrandLogoProps) {
  const isDarkBg = variant === "dark-bg";

  return (
    <span className="inline-flex items-center gap-2.5 min-w-0">
      <span
        className={`flex shrink-0 items-center justify-center rounded-lg border transition-colors ${
          compact ? "h-8 w-8" : "h-9 w-9"
        } ${
          isDarkBg
            ? "border-[#C2592B]/40 bg-[#292524] text-[#D97745]"
            : "border-[#C2592B]/25 bg-[#1C1917] text-[#D97745]"
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={compact ? "h-4.5 w-4.5" : "h-5 w-5"}
        >
          <path
            d="M4.5 18V6.8C4.5 6.36 4.98 6.08 5.36 6.3L12 10.2L18.64 6.3C19.02 6.08 19.5 6.36 19.5 6.8V18"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="15.2" r="1.8" fill="currentColor" />
        </svg>
      </span>

      <span className="flex flex-col min-w-0">
        <span
          className={`truncate font-bold tracking-tight leading-none ${
            compact ? "text-base" : "text-xl"
          } ${isDarkBg ? "text-white" : "text-[#1C1917]"}`}
        >
          Meher
          <span className={isDarkBg ? "text-[#D97745]" : "text-[#C2592B]"}>
            Gadget
          </span>
        </span>
        {tagline && !compact && (
          <span
            className={`mt-0.5 truncate text-[10.5px] font-medium tracking-wide ${
              isDarkBg ? "text-stone-400" : "text-[#6B655E]"
            }`}
          >
            {tagline}
          </span>
        )}
      </span>
    </span>
  );
}
