"use client";

import { HelpCircle } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { formatHelpCard } from "@/lib/node-help-types";
import { getPublicNodeHelp } from "@/lib/node-help-public";
import type { NodeHelp } from "@/lib/node-help-types";
import type { NodeState, SystemId } from "@/lib/types";

interface Props {
  system: SystemId;
  nodeId: string;
  nodeState?: NodeState;
  teamDetail: boolean;
}

export function BalloonHelp({ system, nodeId, nodeState, teamDetail }: Props) {
  const [help, setHelp] = useState<NodeHelp | null>(() => getPublicNodeHelp(system, nodeId));
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const tipId = useId();

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    setHelp(getPublicNodeHelp(system, nodeId));
  }, [system, nodeId]);

  useEffect(() => {
    if (!teamDetail || !open) return;
    const params = new URLSearchParams({ system, nodeId });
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
  }, [teamDetail, open, system, nodeId, nodeState?.saEmail]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (ev: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(ev.target as Node)) close();
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") close();
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("touchstart", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("touchstart", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  if (!help) return null;

  const text = formatHelpCard(help);

  return (
    <div
      ref={rootRef}
      className="absolute left-2 top-2 z-10"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-describedby={open ? tipId : undefined}
        className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-slate-900/90 text-sky-300/90 shadow-sm transition hover:border-sky-400/40 hover:bg-slate-800 hover:text-sky-200"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        <HelpCircle size={13} strokeWidth={2.25} />
        <span className="sr-only">Ajuda sobre este componente</span>
      </button>
      {open ? (
        <div
          id={tipId}
          role="tooltip"
          className="pointer-events-none absolute left-0 top-full z-30 mt-1.5 w-[min(280px,calc(100vw-2rem))] rounded-xl border border-white/10 bg-slate-950/95 p-3 text-left text-[11px] leading-relaxed text-slate-200 shadow-xl backdrop-blur-md"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {text.split("\n\n").map((para, i) => (
            <p key={i} className={i ? "mt-2 text-slate-300" : "text-slate-100"}>
              {para}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}