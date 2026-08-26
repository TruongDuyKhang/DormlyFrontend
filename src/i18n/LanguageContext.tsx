"use client";

import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import { LanguageCode, Dictionary } from "./types";
import { enDictionary } from "./dictionaries/en";
import { viDictionary } from "./dictionaries/vi";

const dictionaries: Record<LanguageCode, Dictionary> = {
  en: enDictionary,
  vi: viDictionary,
};

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (keyPath: string, defaultText?: string) => string;
  dictionary: Dictionary;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const STORAGE_KEY = "dormly_language";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>("vi"); // Mặc định Tiếng Việt
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
    if (saved && (saved === "en" || saved === "vi")) {
      setLanguageState(saved);
    }
  }, []);

  useEffect(() => {
    const handleCustomChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ code: LanguageCode }>;
      if (customEvent.detail && (customEvent.detail.code === "en" || customEvent.detail.code === "vi")) {
        setLanguageState(customEvent.detail.code);
      }
    };
    window.addEventListener("language-change", handleCustomChange);
    return () => window.removeEventListener("language-change", handleCustomChange);
  }, []);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, lang);
      window.dispatchEvent(new CustomEvent("language-change", { detail: { code: lang } }));
    }
  };

  const dictionary = useMemo(() => {
    return dictionaries[language] || enDictionary;
  }, [language]);

  const t = (keyPath: string, defaultText?: string): string => {
    const keys = keyPath.split(".");
    let current: any = dictionary;

    for (const key of keys) {
      if (current && typeof current === "object" && key in current) {
        current = current[key];
      } else {
        // Fallback to English dictionary if key missing in current language
        let fallback: any = enDictionary;
        for (const fk of keys) {
          if (fallback && typeof fallback === "object" && fk in fallback) {
            fallback = fallback[fk];
          } else {
            return defaultText || keyPath;
          }
        }
        return typeof fallback === "string" ? fallback : defaultText || keyPath;
      }
    }

    return typeof current === "string" ? current : defaultText || keyPath;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, dictionary }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    // Provide a safe fallback if used outside Provider
    return {
      language: "vi" as LanguageCode,
      setLanguage: () => {},
      t: (keyPath: string, defaultText?: string) => defaultText || keyPath,
      dictionary: viDictionary,
    };
  }
  return context;
}
