"use client";

import { HelpCircle } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatHelpCard } from "@/lib/node-help-types";
import { getPublicNodeHelp } from "@/lib/node-help-public";
import type { NodeHelp } from "@/lib/node-help-types";
import type { MonitorLocale } from "@/lib/locale-types";
import { uiStrings } from "@/lib/i18n/ui-strings";
import type { NodeState, SystemId } from "@/lib/types";

interface Props {
  system: SystemId;
  nodeId: string;
  nodeState?: NodeState;
  teamDetail: boolean;
  locale: MonitorLocale;
}

export function BalloonHelp({ system, nodeId, nodeState, teamDetail, locale }: Props) {
  const ui = uiStrings(locale);
  const [help, setHelp] = useState<NodeHelp | null>(() => getPublicNodeHelp(system, nodeId, locale));
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const tipId = useId();
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    setHelp(getPublicNodeHelp(system, nodeId, locale));
  }, [system, nodeId, locale]);

  useEffect(() => {
    if (!teamDetail || !open) return;
    const params = new URLSearchParams({ system, nodeId, locale });
    if (nodeState?.saEmail) params.set("saEmail", nodeState.saEmail);
    let cancelled = false;
    void fetch(`/api/node-help?${params}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { help?: NodeHelp } | null) => {
        if (!cancelled && data?.help) setHelp(data.help);
      });
    return () => {
      cancelled = true;
    };
  }, [teamDetail, open, system, nodeId, nodeState?.saEmail, locale]);

  const reposition = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const w = Math.min(280, window.innerWidth - 16);
    let left = r.left;
    if (left + w > window.innerWidth - 8) left = window.innerWidth - w - 8;
    setPos({ top: r.bottom + 6, left: Math.max(8, left), width: w });
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    reposition();
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open, reposition]);

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!help) return null;

  const text = formatHelpCard(help, locale);

  const tooltip =
    open && pos
      ? createPortal(
          <div
            id={tipId}
            role="tooltip"
            className="pointer-events-none fixed z-[9999] rounded-2xl border border-white/10 bg-slate-950/98 p-3 text-left text-[11px] leading-relaxed text-slate-200 shadow-2xl ring-1 ring-white/5 backdrop-blur-md"
            style={{ top: pos.top, left: pos.left, width: pos.width }}
          >
            {text.split("\n\n").map((para, i) => (
              <p key={i} className={i ? "mt-2 text-slate-300" : "text-slate-100"}>
                {para}
              </p>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div
      className={`absolute left-2 top-2 ${open ? "z-[100]" : "z-10"}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={btnRef}
        type="button"
        aria-expanded={open}
        aria-describedby={open ? tipId : undefined}
        className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-slate-900/95 text-sky-300/90 shadow-md transition hover:border-sky-400/40 hover:bg-slate-800 hover:text-sky-200"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        <HelpCircle size={13} strokeWidth={2.25} />
        <span className="sr-only">{ui.helpSr}</span>
      </button>
      {tooltip}
    </div>
  );
}