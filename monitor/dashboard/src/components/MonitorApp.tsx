"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
} from "@xyflow/react";
import { AlertTriangle, ChevronDown, Download, Filter, PanelLeftClose, PanelLeftOpen, RefreshCw, Radar } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getLocalizedMaps } from "@/lib/i18n/maps-i18n";
import { uiStrings } from "@/lib/i18n/ui-strings";
import { SYSTEM_ORDER, type SystemMap } from "@/lib/maps";
import { useLocale } from "@/lib/locale-context";
import type { MonitorLocale } from "@/lib/locale-types";
import { STATUS_COLOR, duration, formatBRT, minutesSince, relative, sortIncidents, worst } from "@/lib/format";
import { translatePayloadError, translateScanText } from "@/lib/translate-scan";
import { usePersistedFlag } from "@/lib/use-persisted-flag";
import { incidentHourlyLabel, nodeDisplay, systemProblemCounts } from "@/lib/display-problems";
import type { Incident, ScanRecord, StatePayload, Status, SystemId } from "@/lib/types";
import { BalloonNode, type BalloonNodeType } from "./BalloonNode";
import { AdminAccessPanel } from "./AdminAccessPanel";
import { DetailDrawer } from "./DetailDrawer";
import { ScanNotificationsPanel } from "./ScanNotificationsPanel";

const nodeTypes = { balloon: BalloonNode };
const STALE_MIN = 40;

export function MonitorApp({
  initial,
  initialSystem,
}: {
  initial: StatePayload;
  initialSystem?: SystemId;
}) {
  const [payload, setPayload] = useState<StatePayload>(initial);
  const [system, setSystem] = useState<SystemId>(initialSystem ?? "igsystem");
  const [selected, setSelected] = useState<string | null>(null);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = usePersistedFlag("hive-monitor-sidebar-open", true);
  const { locale, toggleLocale } = useLocale();
  const ui = uiStrings(locale);
  const maps = useMemo(() => getLocalizedMaps(locale), [locale]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.ok) setPayload((await res.json()) as StatePayload);
    } finally {
      setRefreshing(false);
      setNow(Date.now());
    }
  }, []);

  const adminLogout = useCallback(async () => {
    await fetch("/api/admin-auth", { method: "DELETE" });
    await refresh();
  }, [refresh]);

  useEffect(() => {
    const poll = setInterval(refresh, 60_000);
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [refresh]);

  const { state } = payload;
  const lastScan = state.scans[state.scans.length - 1];
  const staleMin = minutesSince(state.updatedAt, now);
  const stale = payload.source === "github" && staleMin > STALE_MIN;

  const fullDetail = !payload.restricted;
  const openIncidents = useMemo(() => state.incidents.filter((i) => i.open), [state.incidents]);

  const systemStatus = useMemo(() => {
    const out = {} as Record<SystemId, { status: Status; falhas: number; atencoes: number }>;
    for (const id of SYSTEM_ORDER) {
      out[id] = systemProblemCounts(state.nodes[id], openIncidents, id, fullDetail);
    }
    return out;
  }, [state.nodes, openIncidents, fullDetail]);

  const lastScanStatus = new Set(Object.values(lastScan?.statuses ?? {}));
  const totalFalhas = SYSTEM_ORDER.reduce((n, id) => n + systemStatus[id].falhas, 0);
  const totalAtencoes = SYSTEM_ORDER.reduce((n, id) => n + systemStatus[id].atencoes, 0);

  const selectNode = useCallback((sys: SystemId, nodeId: string) => {
    setSystem(sys);
    setSelected(nodeId);
  }, []);

  const map = maps[system];
  const selectedNode = map.nodes.find((n) => n.id === selected) ?? null;
  const lastScanSummary =
    lastScan && (lastScanStatus.has("falha") || lastScanStatus.has("atencao"))
      ? translateScanText(lastScan.summary, locale)
      : ui.scanAllOk;

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[#070a12] text-slate-200">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(56,189,248,0.10),transparent_70%)]" />

      <header className="relative z-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-white/5 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400/15 text-sky-300">
            <Radar size={19} />
          </div>
          <div>
            <h1 className="text-[15px] font-semibold tracking-tight text-slate-50">{ui.appTitle}</h1>
            <p className="text-[11px] text-slate-500">{ui.appSubtitle}</p>
          </div>
        </div>

        <nav className="flex rounded-2xl border border-white/10 bg-white/[0.03] p-1">
          {SYSTEM_ORDER.map((id) => {
            const st = systemStatus[id];
            const active = id === system;
            return (
              <button
                key={id}
                onClick={() => {
                  setSystem(id);
                  setSelected(null);
                }}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-sm transition ${
                  active ? "bg-white/10 text-slate-50 shadow-inner" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[st.status], boxShadow: `0 0 10px ${STATUS_COLOR[st.status]}` }} />
                {maps[id].title}
                {st.falhas + st.atencoes > 0 ? (
                  <span className="rounded-full bg-white/10 px-1.5 text-[11px] text-slate-300">{st.falhas + st.atencoes}</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex flex-wrap items-center gap-3 text-xs">
          <Counter
            color={STATUS_COLOR.falha}
            value={totalFalhas}
            label={totalFalhas === 1 ? ui.failure : ui.failures}
          />
          <Counter
            color={STATUS_COLOR.atencao}
            value={totalAtencoes}
            label={totalAtencoes === 1 ? ui.attention : ui.attentions}
          />
          <div className="hidden h-5 w-px bg-white/10 md:block" />
          <div className="text-slate-400">
            <span className="text-slate-500">{ui.lastScan} </span>
            <span className={stale ? "text-amber-300" : "text-slate-200"}>{relative(state.updatedAt, now, locale)}</span>
            {lastScan?.durationSec ? <span className="text-slate-500"> · {duration(lastScan.durationSec)}</span> : null}
          </div>
          <button
            type="button"
            onClick={toggleLocale}
            className="rounded-xl border border-white/10 px-3 py-1.5 font-medium text-slate-200 transition hover:bg-white/5"
            aria-label={locale === "pt" ? ui.langToEn : ui.langToPt}
          >
            {locale === "pt" ? ui.langToEn : ui.langToPt}
          </button>
          {payload.access === "admin" ? (
            <button
              type="button"
              onClick={() => void adminLogout()}
              className="rounded-xl border border-violet-300/25 px-3 py-1.5 text-xs font-medium text-violet-100 transition hover:bg-violet-400/10"
            >
              {ui.adminLogout}
            </button>
          ) : null}
          <button
            onClick={() => setOnlyProblems((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 transition ${
              onlyProblems ? "border-amber-300/40 bg-amber-300/10 text-amber-200" : "border-white/10 text-slate-300 hover:bg-white/5"
            }`}
          >
            <Filter size={13} /> {ui.filterProblems}
          </button>
          <button
            onClick={refresh}
            className="rounded-xl border border-white/10 p-1.5 text-slate-300 transition hover:bg-white/5"
            aria-label={ui.refresh}
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          </button>
          <a
            href="/janelinha/hive-janelinha.zip"
            download="hive-janelinha.zip"
            title="Windows: extraia a pasta. Primeira vez: Iniciar-HiveMonitor.vbs (cria atalho com ícone). Depois: HiveMonitor.lnk. Faixa escura com números em destaque. Desbloquear nas Propriedades se o Windows bloquear."
            className="flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-emerald-100 transition hover:bg-emerald-400/15"
          >
            <Download size={13} /> {ui.downloadWidget}
          </a>
        </div>
      </header>

      {payload.restricted ? (
        <div className="relative z-10 border-b border-sky-300/10 bg-sky-300/[0.06] px-5 py-2 text-xs text-sky-100/90">
          {ui.publicBanner}
        </div>
      ) : null}

      {payload.restricted && payload.adminLoginAvailable ? (
        <AdminAccessPanel onUnlocked={refresh} />
      ) : null}

      {payload.source === "seed" || stale ? (
        <div className="relative z-10 flex items-center gap-2 border-b border-amber-300/10 bg-amber-300/[0.06] px-5 py-2 text-xs text-amber-200/90">
          <AlertTriangle size={14} />
          {stale
            ? ui.staleScan(staleMin)
            : payload.error
              ? ui.seedBannerError(translatePayloadError(payload.error, locale) ?? payload.error)
              : payload.source === "seed"
                ? ui.seedBannerWait
                : ui.seedBannerInitial}
        </div>
      ) : null}

      <main className="relative flex min-h-0 flex-1">
        <aside
          className={`relative z-10 hidden shrink-0 flex-col border-r border-white/5 bg-slate-950/40 transition-[width] duration-200 lg:flex ${
            sidebarOpen ? "w-[260px]" : "w-11"
          }`}
        >
          {sidebarOpen ? (
            <>
              <div className="border-b border-white/5 p-4">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-semibold tracking-tight text-slate-50">{map.title}</h2>
                    <p className="mt-0.5 text-[11px] text-slate-500">{map.tagline}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="shrink-0 rounded-xl p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-slate-200"
                    aria-label={ui.sidebarCollapse}
                  >
                    <PanelLeftClose size={16} />
                  </button>
                </div>
                {lastScan ? (
                  <p className="mt-2 line-clamp-2 text-[11px] text-slate-500">{lastScanSummary}</p>
                ) : null}
                <ScanStrip scans={state.scans} system={system} locale={locale} ui={ui} />
                <ScanNotificationsPanel
                  scans={state.scans}
                  incidents={state.incidents}
                  now={now}
                  locale={locale}
                  restricted={!!payload.restricted}
                  ui={ui}
                />
              </div>
              <IncidentList incidents={openIncidents} now={now} onPick={selectNode} maps={maps} locale={locale} ui={ui} />
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center py-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-white/5 hover:text-slate-100"
                aria-label={ui.sidebarExpand}
                title={ui.openProblems}
              >
                <PanelLeftOpen size={18} />
              </button>
              {openIncidents.length > 0 ? (
                <span
                  className="mt-2 flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-slate-950"
                  style={{ background: STATUS_COLOR.atencao }}
                  title={`${openIncidents.length} problema(s) aberto(s)`}
                >
                  {openIncidents.length > 9 ? "9+" : openIncidents.length}
                </span>
              ) : null}
              <div className="mt-auto -rotate-90 whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600">
                {ui.problemsRail}
              </div>
            </div>
          )}
        </aside>

        <section className="relative min-w-0 flex-1">
          <ReactFlowProvider key={`${system}-${locale}`}>
            <SystemFlow
              system={system}
              map={map}
              payload={payload}
              selected={selected}
              onlyProblems={onlyProblems}
              now={now}
              locale={locale}
              onSelect={(id) => setSelected(id)}
            />
          </ReactFlowProvider>

          <div className="absolute bottom-20 right-4 z-10 hidden max-h-[32vh] w-[min(340px,calc(100%-2rem))] overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/85 p-3 shadow-2xl backdrop-blur-xl sm:block lg:hidden">
            <ScanNotificationsPanel
              scans={state.scans}
              incidents={state.incidents}
              now={now}
              locale={locale}
              restricted={!!payload.restricted}
              ui={ui}
            />
          </div>

          <MobileFeed incidents={openIncidents} now={now} onPick={selectNode} maps={maps} locale={locale} ui={ui} />

          <DetailDrawer
            system={system}
            node={selectedNode}
            nodeState={selectedNode ? state.nodes[system]?.[selectedNode.id] : undefined}
            incidents={selectedNode ? state.incidents.filter((i) => i.system === system && i.node === selectedNode.id) : []}
            scans={state.scans}
            now={now}
            teamView={!payload.restricted}
            locale={locale}
            onClose={() => setSelected(null)}
          />
        </section>
      </main>
    </div>
  );
}

function Counter({ color, value, label }: { color: string; value: number; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-base font-semibold tabular-nums" style={{ color: value ? color : "#64748b" }}>
        {value}
      </span>
      <span className="text-slate-500">{label}</span>
    </div>
  );
}

function SystemFlow({
  system,
  map,
  payload,
  selected,
  onlyProblems,
  now,
  locale,
  onSelect,
}: {
  system: SystemId;
  map: SystemMap;
  payload: StatePayload;
  selected: string | null;
  onlyProblems: boolean;
  now: number;
  locale: MonitorLocale;
  onSelect: (id: string | null) => void;
}) {
  const nodeStates = useMemo(() => payload.state.nodes[system] ?? {}, [payload.state.nodes, system]);
  const lastScanAt = payload.state.scans[payload.state.scans.length - 1]?.at;
  const fullDetail = !payload.restricted;
  const openIncidents = useMemo(
    () => payload.state.incidents.filter((i) => i.open),
    [payload.state.incidents],
  );

  const nodes: BalloonNodeType[] = useMemo(
    () =>
      map.nodes.map((n) => {
        const incidents = openIncidents.filter((i) => i.system === system && i.node === n.id);
        const display =
          n.kind === "actor"
            ? null
            : nodeDisplay(nodeStates[n.id], openIncidents, system, n.id, fullDetail);
        const st = display?.status ?? null;
        const fresh = incidents.some((i) => i.firstSeen === lastScanAt || minutesSince(i.firstSeen, now) < 35);
        return {
          id: n.id,
          type: "balloon",
          position: { x: n.x, y: n.y },
          selected: n.id === selected,
          data: {
            system,
            node: n,
            status: st,
            nodeState: nodeStates[n.id],
            showHelp: true,
            teamDetail: fullDetail,
            locale,
            openCount: incidents.length,
            fresh,
            hourlyOnly: display?.hourlyOnly ?? false,
            dimmed: onlyProblems && (st === null || st === "ok" || st === "desconhecido"),
          },
        };
      }),
    [map, nodeStates, fullDetail, openIncidents, system, selected, onlyProblems, lastScanAt, now, locale],
  );

  const edges: Edge[] = useMemo(
    () =>
      map.edges.map((e) => {
        const target = nodeDisplay(nodeStates[e.to], openIncidents, system, e.to, fullDetail).status;
        const hot = target === "falha" || target === "atencao";
        const color = hot ? STATUS_COLOR[target] : "#475569";
        return {
          id: `${e.from}-${e.to}`,
          source: e.from,
          target: e.to,
          animated: !e.dashed,
          style: {
            stroke: color,
            strokeWidth: hot ? 1.8 : 1.2,
            strokeDasharray: e.dashed ? "5 5" : undefined,
            opacity: onlyProblems && !hot ? 0.2 : hot ? 0.9 : 0.55,
          },
          markerEnd: { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
        };
      }),
    [map, nodeStates, openIncidents, system, fullDetail, onlyProblems],
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.18 }}
      minZoom={0.3}
      maxZoom={1.8}
      nodesConnectable={false}
      elementsSelectable
      onNodeClick={(_, n) => onSelect(n.id)}
      onPaneClick={() => onSelect(null)}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="#1e293b" />
      <Controls showInteractive={false} position="bottom-right" />
    </ReactFlow>
  );
}

type PickFn = (system: SystemId, node: string) => void;

function IncidentRows({
  incidents,
  now,
  onPick,
  maps,
  locale,
  ui,
}: {
  incidents: Incident[];
  now: number;
  onPick: PickFn;
  maps: Record<SystemId, SystemMap>;
  locale: MonitorLocale;
  ui: ReturnType<typeof uiStrings>;
}) {
  const list = sortIncidents(incidents);
  if (list.length === 0) {
    return <p className="px-5 py-4 text-xs text-slate-500">{ui.noOpenProblems}</p>;
  }
  return (
    <ul className="divide-y divide-white/[0.04]">
      {list.map((inc) => (
        <li key={inc.id}>
          <button
            onClick={() => onPick(inc.system, inc.node)}
            className="flex w-full gap-3 px-5 py-3 text-left transition hover:bg-white/[0.04]"
          >
            <span
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
              style={{ background: STATUS_COLOR[inc.severity], boxShadow: `0 0 8px ${STATUS_COLOR[inc.severity]}` }}
            />
            <span className="min-w-0">
              <span className="block text-[11px] text-slate-500">
                {maps[inc.system].title} · {maps[inc.system].nodes.find((n) => n.id === inc.node)?.label ?? inc.node} ·{" "}
                {relative(inc.lastSeen, now, locale)}
              </span>
              <span className="line-clamp-2 text-[13px] leading-snug text-slate-200">
                {translateScanText(inc.summary, locale)}
              </span>
              {inc.hourly ? (
                <span className="mt-1 block text-[10px] text-sky-400/90">
                  {incidentHourlyLabel(inc.lastSeen, locale)}
                </span>
              ) : null}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function IncidentList({
  incidents,
  now,
  onPick,
  maps,
  locale,
  ui,
}: {
  incidents: Incident[];
  now: number;
  onPick: PickFn;
  maps: Record<SystemId, SystemMap>;
  locale: MonitorLocale;
  ui: ReturnType<typeof uiStrings>;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 px-5 pb-2 pt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
        {ui.openProblems}
        <span className="rounded-full bg-white/10 px-1.5 text-[11px] font-medium normal-case tracking-normal text-slate-300">
          {incidents.length}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
        <IncidentRows incidents={incidents} now={now} onPick={onPick} maps={maps} locale={locale} ui={ui} />
      </div>
    </div>
  );
}

function MobileFeed({
  incidents,
  now,
  onPick,
  maps,
  locale,
  ui,
}: {
  incidents: Incident[];
  now: number;
  onPick: PickFn;
  maps: Record<SystemId, SystemMap>;
  locale: MonitorLocale;
  ui: ReturnType<typeof uiStrings>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="absolute bottom-4 left-4 z-10 w-[min(360px,calc(100%-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/85 shadow-2xl backdrop-blur-xl lg:hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium text-slate-200"
      >
        <span className="h-2 w-2 rounded-full" style={{ background: incidents.length ? STATUS_COLOR.atencao : STATUS_COLOR.ok }} />
        {ui.openProblems}
        <span className="text-slate-500">({incidents.length})</span>
        <ChevronDown size={16} className={`ml-auto text-slate-500 transition ${open ? "" : "-rotate-90"}`} />
      </button>
      {open ? (
        <div className="max-h-[45vh] overflow-y-auto border-t border-white/5">
          <IncidentRows
            incidents={incidents}
            now={now}
            onPick={(s, n) => {
              setOpen(false);
              onPick(s, n);
            }}
            maps={maps}
            locale={locale}
            ui={ui}
          />
        </div>
      ) : null}
    </div>
  );
}

function ScanStrip({
  scans,
  system,
  locale,
  ui,
}: {
  scans: ScanRecord[];
  system: SystemId;
  locale: MonitorLocale;
  ui: ReturnType<typeof uiStrings>;
}) {
  const recent = scans.slice(-48);
  if (recent.length === 0) return null;
  return (
    <div className="mt-4">
      <div className="mb-1.5 flex justify-between text-[10px] uppercase tracking-wider text-slate-600">
        <span>{ui.scans24h}</span>
        <span>{recent.length}</span>
      </div>
      <div className="flex h-5 gap-[2px]">
        {recent.map((scan) => {
          const st = worst(
            Object.entries(scan.statuses)
              .filter(([k]) => k.startsWith(`${system}:`))
              .map(([, v]) => v),
          );
          return (
            <div
              key={scan.at}
              title={`${formatBRT(scan.at, true, locale)} · ${translateScanText(scan.summary, locale)}`}
              className="flex-1 rounded-[2px]"
              style={{ background: STATUS_COLOR[st], opacity: 0.8, maxWidth: 10 }}
            />
          );
        })}
      </div>
    </div>
  );
}
