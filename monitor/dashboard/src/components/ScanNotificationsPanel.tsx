"use client";

import { Bell, ChevronDown, Moon } from "lucide-react";
import { useMemo, useState } from "react";
import { STATUS_COLOR, relative } from "@/lib/format";
import type { UiStrings } from "@/lib/i18n/ui-strings";
import type { MonitorLocale } from "@/lib/locale-types";
import { buildScanNotifications, type ScanNotification } from "@/lib/scan-notifications";
import type { Incident, ScanRecord } from "@/lib/types";

export function ScanNotificationsPanel({
  scans,
  incidents,
  now,
  locale,
  restricted,
  ui,
}: {
  scans: ScanRecord[];
  incidents: Incident[];
  now: number;
  locale: MonitorLocale;
  restricted: boolean;
  ui: UiStrings;
}) {
  const [open, setOpen] = useState(true);
  const notifications = useMemo(
    () =>
      buildScanNotifications(scans, incidents, now, locale, restricted, {
        night: ui.notificationsNightTitle,
        recentSection: ui.notificationsRecent,
      }),
    [scans, incidents, now, locale, restricted, ui.notificationsNightTitle, ui.notificationsRecent],
  );

  if (notifications.length === 0) return null;

  const night = notifications.find((n) => n.kind === "night");
  const recent = notifications.filter((n) => n.kind === "recent").slice(0, 6);

  return (
    <div className="mt-4 border-t border-white/5 pt-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500"
      >
        <Bell size={13} className="text-sky-400/80" />
        {ui.notificationsSection}
        <ChevronDown size={14} className={`ml-auto transition ${open ? "" : "-rotate-90"}`} />
      </button>

      {open ? (
        <div className="mt-3 space-y-3">
          {night ? <NotificationCard note={night} now={now} locale={locale} icon="moon" prominent /> : null}
          {recent.length > 0 ? (
            <div>
              <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-600">{ui.notificationsRecent}</p>
              <ul className="space-y-2">
                {recent.map((note) => (
                  <li key={note.id}>
                    <NotificationCard note={note} now={now} locale={locale} compact />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function NotificationCard({
  note,
  now,
  locale,
  compact,
  prominent,
  icon,
}: {
  note: ScanNotification;
  now: number;
  locale: MonitorLocale;
  compact?: boolean;
  prominent?: boolean;
  icon?: "moon";
}) {
  const color = STATUS_COLOR[note.severity];
  return (
    <article
      className={`rounded-xl border text-left ${
        prominent ? "border-sky-400/20 bg-sky-400/[0.06] p-3" : "border-white/[0.06] bg-white/[0.02] px-3 py-2"
      }`}
    >
      <div className="flex items-start gap-2">
        {icon === "moon" ? (
          <Moon size={15} className="mt-0.5 shrink-0 text-sky-300/90" aria-hidden />
        ) : (
          <span
            className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
            style={{ background: color, boxShadow: note.severity !== "ok" ? `0 0 8px ${color}` : undefined }}
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="mb-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className={`font-medium text-slate-200 ${compact ? "text-[11px]" : "text-[12px]"}`}>{note.title}</span>
            <span className="text-[10px] text-slate-600">{note.periodLabel}</span>
            {note.kind === "recent" ? (
              <span className="text-[10px] text-slate-600">{relative(note.at, now, locale)}</span>
            ) : null}
          </div>
          <p className={`leading-snug text-slate-300 ${compact ? "text-[11px]" : "text-[12px]"}`}>{note.body}</p>
          {note.bullets.length > 0 ? (
            <ul className={`mt-1.5 space-y-0.5 text-slate-500 ${compact ? "text-[10px]" : "text-[11px]"}`}>
              {note.bullets.map((b) => (
                <li key={b} className="line-clamp-2">
                  · {b}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </article>
  );
}