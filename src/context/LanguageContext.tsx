"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { DICTIONARY, formatBDT, type Language, type TranslationDictionary } from "@/lib/i18n";

const STORAGE_KEY = "mehergadget_lang";
const LANG_CHANGE_EVENT = "mehergadget:lang-change";

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: TranslationDictionary;
  formatPrice: (amount: number) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readStoredLang(): Language {
  if (typeof window === "undefined") {
    return "en";
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "bn" ? "bn" : "en";
  } catch {
    return "en";
  }
}

function subscribeToLang(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      callback();
    }
  };
  const handleCustom = () => {
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(LANG_CHANGE_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(LANG_CHANGE_EVENT, handleCustom);
  };
}

function applyHtmlLanguage(lang: Language) {
  if (typeof document === "undefined") {
    return;
  }
  const html = document.documentElement;
  html.lang = lang;
  html.classList.toggle("font-bn", lang === "bn");
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore<Language>(
    subscribeToLang,
    readStoredLang,
    () => "en"
  );

  useEffect(() => {
    applyHtmlLanguage(lang);
  }, [lang]);

  const setLang = useCallback((nextLang: Language) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, nextLang);
      } catch {
        // Ignore storage write failures in private browsing modes.
      }
      applyHtmlLanguage(nextLang);
      window.dispatchEvent(new Event(LANG_CHANGE_EVENT));
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "bn" : "en");
  }, [lang, setLang]);

  const formatPrice = useCallback(
    (amount: number) => formatBDT(amount, lang),
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: DICTIONARY[lang],
      formatPrice,
    }),
    [lang, setLang, toggleLang, formatPrice]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
