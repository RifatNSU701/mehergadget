"use client";

import { useLanguage } from "@/context/LanguageContext";

interface LanguageToggleProps {
  compact?: boolean;
  tone?: "dark" | "light";
}

export function LanguageToggle({
  compact = false,
  tone = "dark",
}: LanguageToggleProps) {
  const { lang, setLang } = useLanguage();
  const isDark = tone === "dark";

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center rounded-md border p-0.5 ${
        isDark
          ? "border-[#292524] bg-[#1C1917]"
          : "border-[#E5E0D8] bg-white"
      } ${compact ? "text-[11px]" : "text-[11.5px]"}`}
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`rounded-[4px] font-semibold transition-colors cursor-pointer ${
          compact ? "px-1.5 py-0.5" : "px-2 py-0.5"
        } ${
          lang === "en"
            ? "bg-[#C2592B] text-white"
            : isDark
              ? "text-stone-300 hover:text-white"
              : "text-[#6B655E] hover:text-[#1C1917]"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("bn")}
        aria-pressed={lang === "bn"}
        className={`rounded-[4px] font-semibold transition-colors cursor-pointer ${
          compact ? "px-1.5 py-0.5" : "px-2 py-0.5"
        } ${
          lang === "bn"
            ? "bg-[#C2592B] text-white"
            : isDark
              ? "text-stone-300 hover:text-white"
              : "text-[#6B655E] hover:text-[#1C1917]"
        }`}
      >
        বাংলা
      </button>
    </div>
  );
}
