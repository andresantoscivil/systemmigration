"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LOCALE_STORAGE_KEY, type MonitorLocale, parseLocale } from "./locale-types";

interface LocaleContextValue {
  locale: MonitorLocale;
  setLocale: (next: MonitorLocale) => void;
  toggleLocale: () => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function applyDocumentLang(locale: MonitorLocale) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale === "en" ? "en" : "pt-BR";
  }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<MonitorLocale>("pt");

  useEffect(() => {
    try {
      setLocaleState(parseLocale(localStorage.getItem(LOCALE_STORAGE_KEY)));
    } catch {
      /* ignore */
    }
    applyDocumentLang(parseLocale(localStorage.getItem(LOCALE_STORAGE_KEY)));
  }, []);

  const setLocale = useCallback((next: MonitorLocale) => {
    setLocaleState(next);
    applyDocumentLang(next);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "pt" ? "en" : "pt");
  }, [locale, setLocale]);

  const value = useMemo(() => ({ locale, setLocale, toggleLocale }), [locale, setLocale, toggleLocale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}