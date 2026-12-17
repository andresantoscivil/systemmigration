"use client";

import { usePathname, useRouter } from "next/navigation";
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

function syncUrl(router: ReturnType<typeof useRouter>, pathname: string, locale: MonitorLocale) {
  if (locale === "en" && pathname !== "/en") {
    router.replace("/en");
    return;
  }
  if (locale === "pt" && pathname === "/en") {
    router.replace("/");
  }
}

export function LocaleProvider({
  children,
  routeLocale,
}: {
  children: ReactNode;
  routeLocale?: MonitorLocale;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [locale, setLocaleState] = useState<MonitorLocale>(routeLocale ?? "pt");

  useEffect(() => {
    if (routeLocale === "en" || pathname === "/en") {
      setLocaleState("en");
      applyDocumentLang("en");
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, "en");
      } catch {
        /* ignore */
      }
      return;
    }
    try {
      const stored = parseLocale(localStorage.getItem(LOCALE_STORAGE_KEY));
      setLocaleState(stored);
      applyDocumentLang(stored);
    } catch {
      applyDocumentLang("pt");
    }
  }, [routeLocale, pathname]);

  const setLocale = useCallback(
    (next: MonitorLocale) => {
      setLocaleState(next);
      applyDocumentLang(next);
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, next);
      } catch {
        /* ignore */
      }
      syncUrl(router, pathname, next);
    },
    [pathname, router],
  );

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