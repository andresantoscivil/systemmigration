"use client";

import { Suspense, type ReactNode } from "react";
import { LoadingMap } from "@/components/LoadingMap";
import { LocaleProvider } from "@/lib/locale-context";
import type { MonitorLocale } from "@/lib/locale-types";

export function MonitorMapShell({
  children,
  routeLocale,
}: {
  children: ReactNode;
  routeLocale?: MonitorLocale;
}) {
  return (
    <LocaleProvider routeLocale={routeLocale}>
      <Suspense fallback={<LoadingMap />}>{children}</Suspense>
    </LocaleProvider>
  );
}