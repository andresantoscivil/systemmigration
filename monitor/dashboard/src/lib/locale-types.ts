export type MonitorLocale = "pt" | "en";

export const LOCALE_STORAGE_KEY = "hive-monitor-locale";

export function parseLocale(raw: string | null | undefined): MonitorLocale {
  return raw === "en" ? "en" : "pt";
}