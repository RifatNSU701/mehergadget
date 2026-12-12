import React from "react";
import Image from "next/image";

interface BrandLogoProps {
  variant?: "dark-bg" | "light-bg";
  compact?: boolean;
  tagline?: string;
  priority?: boolean;
  showText?: boolean;
}

export function BrandLogo({
  variant = "dark-bg",
  compact = false,
  tagline,
  priority = false,
  showText = true,
}: BrandLogoProps) {
  const isDarkBg = variant === "dark-bg";

  return (
    <span className="inline-flex items-center gap-2.5 min-w-0">
      <span
        className={`relative block shrink-0 overflow-hidden rounded-lg border border-[#C2592B]/30 bg-[#1C1917] ${
          compact ? "h-8 w-8" : "h-9 w-9"
        }`}
      >
        <Image
          src="/logo.png"
          alt="MeherGadget"
          width={72}
          height={72}
          priority={priority}
          className="h-full w-full object-cover"
        />
      </span>

      {showText && (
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
      )}
    </span>
  );
}
