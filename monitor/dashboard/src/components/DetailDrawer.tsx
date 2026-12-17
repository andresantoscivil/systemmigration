"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { usePersistedFlag } from "@/lib/use-persisted-flag";
import type { MapNode } from "@/lib/maps";
import { uiStrings } from "@/lib/i18n/ui-strings";
import type { MonitorLocale } from "@/lib/locale-types";
import { STATUS_COLOR, formatBRT, relative, sortIncidents, statusLabel } from "@/lib/format";
import { translateScanText } from "@/lib/translate-scan";
import type { Incident, NodeState, ScanRecord, Status, SystemId } from "@/lib/types";
import { useEffect, useState } from "react";
import { formatHelpCard } from "@/lib/node-help-types";
import type { NodeHelp } from "@/lib/node-help-types";
import { getPublicNodeHelp } from "@/lib/node-help-public";
import { ICONS } from "./icons";
import { IncidentAdvisorChat } from "./IncidentAdvisorChat";

interface Props {
  system: SystemId;
  node: MapNode | null;
  nodeState: NodeState | undefined;
  incidents: Incident[];
  scans: ScanRecord[];
  now: number;
  teamView: boolean;
  locale: MonitorLocale;
  onClose: () => void;
}

export function DetailDrawer({ system, node, nodeState, incidents, scans, now, teamView, locale, onClose }: Props) {
  const ui = uiStrings(locale);
  const [expanded, setExpanded] = usePersistedFlag("hive-monitor-drawer-expanded", true);

  return (
    <AnimatePresence>
      {node ? (
        <motion.aside
          key={`${system}:${node.id}`}
          initial={{ x: 40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 40, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 32 }}
          className={`absolute inset-y-3 right-3 z-20 flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-950/85 shadow-2xl backdrop-blur-xl ${
            expanded ? "w-[calc(100%-1.5rem)] sm:w-[340px]" : "w-12"
          }`}
        >
          {expanded ? (
            <DrawerBody
              system={system}
              node={node}
              nodeState={nodeState}
              incidents={incidents}
              scans={scans}
              now={now}
              teamView={teamView}
              locale={locale}
              ui={ui}
              onClose={onClose}
              onMinimize={() => setExpanded(false)}
            />
          ) : (
            <DrawerRail
              node={node}
              nodeState={nodeState}
              ui={ui}
              onExpand={() => setExpanded(true)}
              onClose={onClose}
            />
          )}
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}

function DrawerRail({
  node,
  nodeState,
  ui,
  onExpand,
  onClose,
}: {
  node: MapNode;
  nodeState?: NodeState;
  ui: ReturnType<typeof uiStrings>;
  onExpand: () => void;
  onClose: () => void;
}) {
  const status: Status | null = node.kind === "actor" ? null : (nodeState?.status ?? "desconhecido");
  const color = status ? STATUS_COLOR[status] : "#64748b";
  return (
    <div className="flex h-full flex-col items-center py-3">
      <button
        type="button"
        onClick={onExpand}
        className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-slate-100"
        aria-label={ui.drawerExpand}
      >
        <ChevronLeft size={18} />
      </button>
      <span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 10px ${color}` }} />
      <p
        className="mt-3 flex-1 px-1 text-center text-[10px] font-medium leading-snug text-slate-300 [writing-mode:vertical-rl]"
        title={node.label}
      >
        {node.label}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-2 rounded-xl p-1.5 text-slate-500 transition hover:bg-white/10 hover:text-slate-200"
        aria-label={ui.close}
      >
        <X size={16} />
      </button>
    </div>
  );
}

function DrawerBody({
  system,
  node,
  nodeState,
  incidents,
  scans,
  now,
  teamView,
  locale,
  ui,
  onClose,
  onMinimize,
}: Props & { node: MapNode; ui: ReturnType<typeof uiStrings>; onMinimize: () => void }) {
  const Icon = ICONS[node.icon];
  const status: Status | null = node.kind === "actor" ? null : (nodeState?.status ?? "desconhecido");
  const color = status ? STATUS_COLOR[status] : "#64748b";
  const list = sortIncidents(incidents);
  const key = `${system}:${node.id}`;
  const history = scans.slice(-48);
  const [help, setHelp] = useState<NodeHelp | null>(() => getPublicNodeHelp(system, node.id, locale));

  useEffect(() => {
    setHelp(getPublicNodeHelp(system, node.id, locale));
    if (!teamView) return;
    const params = new URLSearchParams({ system, nodeId: node.id, locale });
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
  }, [system, node.id, teamView, nodeState?.saEmail, locale]);

  return (
    <>
      <div className="relative border-b border-white/5 p-5">
        <div className="absolute inset-x-0 top-0 h-24 opacity-30" style={{ background: `radial-gradient(120% 100% at 0% 0%, ${color}55, transparent 70%)` }} />
        <div className="relative flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${color}22`, color }}>
            <Icon size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-slate-50">{node.label}</h2>
            <p className="text-sm text-slate-400">{node.about}</p>
          </div>
          <div className="flex shrink-0 gap-0.5">
            <button
              type="button"
              onClick={onMinimize}
              className="rounded-full p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-slate-100"
              aria-label={ui.drawerMinimize}
            >
              <ChevronRight size={18} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-slate-100"
              aria-label={ui.close}
            >
              <X size={18} />
            </button>
          </div>
        </div>
        {status ? (
          <div className="relative mt-4 rounded-2xl border border-white/5 bg-white/[0.03] p-4">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: `0 0 12px ${color}` }} />
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color }}>
                {statusLabel(status, locale)}
              </span>
              {nodeState ? (
                <span className="ml-auto text-xs text-slate-500">{ui.verified(relative(nodeState.checkedAt, now, locale))}</span>
              ) : null}
            </div>
            <p className="mt-2 text-[15px] leading-snug text-slate-100">
              {nodeState?.msg ? translateScanText(nodeState.msg, locale) : ui.notVerifiedYet}
            </p>
          </div>
        ) : null}
        {help ? (
          <section className="relative mt-3 rounded-2xl border border-white/5 bg-white/[0.02] p-4 text-xs leading-relaxed text-slate-300">
            {formatHelpCard(help, locale)
              .split("\n\n")
              .map((para, i) => (
                <p key={i} className={i ? "mt-2" : ""}>
                  {para}
                </p>
              ))}
          </section>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {status && history.length > 0 ? (
          <section className="mb-6">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{ui.last24h}</h3>
            <div className="flex gap-[3px]">
              {history.map((s) => {
                const st = s.statuses[key] ?? "desconhecido";
                return (
                  <div
                    key={s.at}
                    title={`${formatBRT(s.at, true, locale)} · ${statusLabel(st, locale)}`}
                    className="h-6 flex-1 rounded-[3px]"
                    style={{ background: STATUS_COLOR[st], opacity: st === "desconhecido" ? 0.25 : 0.85, maxWidth: 14 }}
                  />
                );
              })}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-slate-600">
              <span>{formatBRT(history[0].at, true, locale)}</span>
              <span>{formatBRT(history[history.length - 1].at, true, locale)}</span>
            </div>
          </section>
        ) : null}

        <section>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {ui.occurrences}{" "}
            {list.length > 0 ? ui.openCount(list.filter((i) => i.open).length) : ""}
          </h3>
          {list.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-500">{ui.nothingOdd}</p>
          ) : (
            <ul className="space-y-3">
              {list.map((inc) => (
                <IncidentCard
                  key={inc.id}
                  inc={inc}
                  now={now}
                  system={system}
                  node={node}
                  teamView={teamView}
                  locale={locale}
                  ui={ui}
                />
              ))}
            </ul>
          )}
        </section>

        {status && (status === "falha" || status === "atencao") && list.every((i) => !i.open) ? (
          <NodeAdvisorFallback
            system={system}
            node={node}
            nodeState={nodeState}
            teamView={teamView}
            locale={locale}
          />
        ) : null}
      </div>
    </>
  );
}

function NodeAdvisorFallback({
  system,
  node,
  nodeState,
  teamView,
  locale,
}: {
  system: SystemId;
  node: MapNode;
  nodeState?: NodeState;
  teamView: boolean;
  locale: MonitorLocale;
}) {
  const synthetic: Incident = {
    id: `${system}:${node.id}:status`,
    system,
    node: node.id,
    severity: nodeState?.status === "falha" ? "falha" : "atencao",
    firstSeen: nodeState?.checkedAt ?? "",
    lastSeen: nodeState?.checkedAt ?? "",
    count: 1,
    summary: nodeState?.msg ? translateScanText(nodeState.msg, locale) : translateScanText("Alerta neste componente.", locale),
    open: true,
    missedScans: 0,
  };
  return (
    <section className="mt-6">
      <IncidentAdvisorChat system={system} node={node} incident={synthetic} teamView={teamView} locale={locale} />
    </section>
  );
}

function IncidentCard({
  inc,
  now,
  system,
  node,
  teamView,
  locale,
  ui,
}: {
  inc: Incident;
  now: number;
  system: SystemId;
  node: MapNode;
  teamView: boolean;
  locale: MonitorLocale;
  ui: ReturnType<typeof uiStrings>;
}) {
  const color = inc.open ? STATUS_COLOR[inc.severity] : "#64748b";
  const countFmt = inc.count > 1 ? inc.count.toLocaleString(locale === "en" ? "en-US" : "pt-BR") : "";
  return (
    <li className={`rounded-2xl border p-4 ${inc.open ? "border-white/10 bg-white/[0.04]" : "border-white/5 bg-transparent"}`}>
      <div className="flex items-center gap-2 text-[11px]">
        <span className="rounded-full px-2 py-0.5 font-semibold" style={{ background: `${color}22`, color }}>
          {inc.open
            ? inc.severity === "falha"
              ? ui.failureLabel
              : ui.attentionLabel
            : ui.resolved}
        </span>
        <span className="text-slate-500">
          {countFmt ? ui.occurrencesCount(countFmt) : ""}
          {inc.open
            ? ui.lastRelative(relative(inc.lastSeen, now, locale))
            : ui.resolvedAt(inc.resolvedAt ? formatBRT(inc.resolvedAt, true, locale) : "")}
        </span>
      </div>
      <p className={`mt-2 text-sm leading-snug ${inc.open ? "text-slate-100" : "text-slate-400"}`}>
        {translateScanText(inc.summary, locale)}
      </p>
      {inc.evidence ? (
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-black/40 px-3 py-2 font-mono text-[11px] text-slate-400">
          {inc.evidence}
        </pre>
      ) : null}
      <div className="mt-2 text-[11px] text-slate-600">
        {ui.since(formatBRT(inc.firstSeen, true, locale))}
        {inc.firstSeen !== inc.lastSeen ? ` · ${ui.until(formatBRT(inc.lastSeen, true, locale))}` : ""}
      </div>
      <IncidentAdvisorChat system={system} node={node} incident={inc} teamView={teamView} locale={locale} />
    </li>
  );
}
