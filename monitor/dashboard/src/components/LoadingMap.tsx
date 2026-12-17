"use client";

import { useLocale } from "@/lib/locale-context";
import { uiStrings } from "@/lib/i18n/ui-strings";

export function LoadingMap() {
  const { locale } = useLocale();
  const ui = uiStrings(locale);
  return (
    <div className="flex h-dvh items-center justify-center bg-[#070a12] text-sm text-slate-500">{ui.loadingMap}</div>
  );
}