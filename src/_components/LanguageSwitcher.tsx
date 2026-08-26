"use client";

import { useState, useEffect, useRef } from "react";
import { Globe, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/LanguageContext";
import { LANGUAGES, LanguageOption, LanguageCode } from "@/i18n/types";

interface LanguageSwitcherProps {
  variant?: "sidebar" | "header" | "compact";
  onLanguageChange?: (langCode: string) => void;
}

export function LanguageSwitcher({ variant = "sidebar", onLanguageChange }: LanguageSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentOption = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const handleSelect = (lang: LanguageOption) => {
    setLanguage(lang.code as LanguageCode);
    setIsOpen(false);
    onLanguageChange?.(lang.code);
  };

  if (!mounted) {
    if (variant === "sidebar") {
      return <div className="min-h-11 w-full" />;
    }
    if (variant === "header") {
      return <div className="h-9 w-28 rounded-full bg-white/20" />;
    }
    return <div className="h-11 w-11" />;
  }

  // Sidebar variant
  if (variant === "sidebar") {
    return (
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-sm text-stone-400 transition hover:bg-white/7 hover:text-stone-100 active:scale-[0.98]"
          )}
        >
          <Globe className="h-4.5 w-4.5 shrink-0" />
          <span className="flex-1 text-left truncate">{currentOption.flag} {currentOption.name}</span>
          <ChevronDown className={cn("h-4 w-4 transition-transform shrink-0", isOpen && "rotate-180")} />
        </button>

        {isOpen && (
          <div className="absolute bottom-full left-0 mb-2 w-full rounded-xl border border-white/20 bg-[#2b2722] shadow-xl overflow-hidden z-50">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang)}
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-2 text-sm transition hover:bg-white/10",
                  language === lang.code ? "text-[#d2b47c] font-semibold" : "text-stone-300"
                )}
              >
                <span className="text-base">{lang.flag}</span>
                <span className="flex-1 text-left">{lang.name}</span>
                {language === lang.code && <Check className="h-4 w-4 text-[#d2b47c]" />}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Header variant
  if (variant === "header") {
    return (
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 rounded-full border border-stone-300 bg-white/70 px-3 py-1.5 text-xs font-semibold text-stone-800 shadow-sm transition hover:bg-white active:scale-[0.98]"
        >
          <Globe className="h-4 w-4 text-stone-600 shrink-0" />
          <span className="whitespace-nowrap">{currentOption.flag} {currentOption.name}</span>
          <ChevronDown className={cn("h-3.5 w-3.5 text-stone-500 transition-transform shrink-0", isOpen && "rotate-180")} />
        </button>

        {isOpen && (
          <div className="absolute right-0 top-full mt-2 w-40 rounded-xl border border-stone-200 bg-white shadow-xl overflow-hidden z-50 py-1">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang)}
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-2 text-xs transition hover:bg-stone-100",
                  language === lang.code ? "text-[#9d7443] font-bold bg-amber-50/60" : "text-stone-700 font-medium"
                )}
              >
                <span className="text-base">{lang.flag}</span>
                <span className="flex-1 text-left">{lang.name}</span>
                {language === lang.code && <Check className="h-3.5 w-3.5 text-[#9d7443]" />}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Compact variant
  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-11 w-11 items-center justify-center rounded-2xl text-stone-400 transition hover:bg-white/7 hover:text-stone-100"
        title={t("common.selectLanguage", "Select Language")}
      >
        <span className="text-base">{currentOption.flag}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-36 rounded-xl border border-white/20 bg-[#2b2722] shadow-xl overflow-hidden z-50">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleSelect(lang)}
              className={cn(
                "flex w-full items-center gap-2 px-3 py-2 text-sm transition hover:bg-white/10",
                language === lang.code ? "text-[#d2b47c] font-semibold" : "text-stone-300"
              )}
            >
              <span className="text-base">{lang.flag}</span>
              <span className="flex-1 text-left">{lang.name}</span>
              {language === lang.code && <Check className="h-4 w-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}