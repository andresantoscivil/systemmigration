"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { memo } from "react";
import type { MapNode } from "@/lib/maps";
import { STATUS_COLOR } from "@/lib/format";
import type { MonitorLocale } from "@/lib/locale-types";
import type { NodeState, Status, SystemId } from "@/lib/types";
import { BalloonHelp } from "./BalloonHelp";
import { ICONS } from "./icons";

export type BalloonData = {
  system: SystemId;
  node: MapNode;
  status: Status | null;
  nodeState?: NodeState;
  showHelp: boolean;
  teamDetail: boolean;
  locale: MonitorLocale;
  openCount: number;
  fresh: boolean;
  hourlyOnly?: boolean;
  dimmed: boolean;
};

export type BalloonNodeType = Node<BalloonData, "balloon">;

function BalloonNodeImpl({ data, selected }: NodeProps<BalloonNodeType>) {
  const { system, node, status, nodeState, showHelp, teamDetail, locale, openCount, fresh, hourlyOnly, dimmed } = data;
  const Icon = ICONS[node.icon];
  const color = status ? STATUS_COLOR[status] : "#64748b";
  const isActor = node.kind === "actor";
  const isMuted = node.kind === "muted";
  const alarming = status === "falha" || status === "atencao";

  return (
    <div
      className="balloon group relative"
      data-status={status ?? "none"}
      style={{
        opacity: dimmed ? 0.22 : 1,
        transform: selected ? "translateY(-2px) scale(1.03)" : undefined,
      }}
    >
      <Handle type="target" position={Position.Top} className="!opacity-0" />
      {showHelp ? (
        <BalloonHelp system={system} nodeId={node.id} nodeState={nodeState} teamDetail={teamDetail} locale={locale} />
      ) : null}
      {alarming && (fresh || status === "falha") ? (
        <span className="balloon-pulse" style={{ borderColor: color }} aria-hidden />
      ) : null}
      <div
        className={[
          "relative flex w-[212px] items-center gap-3 rounded-2xl px-3.5 py-3 backdrop-blur-md transition-all duration-300",
          isActor ? "bg-white/[0.04]" : "bg-slate-900/75",
          isMuted ? "border border-dashed border-slate-500/50" : "border border-white/10",
          "group-hover:-translate-y-0.5 group-hover:bg-slate-800/80",
        ].join(" ")}
        style={{
          boxShadow: isActor
            ? undefined
            : `0 0 0 1.5px ${selected ? "#e2e8f0" : color}${selected ? "" : alarming ? "" : "66"}, 0 10px 30px -12px ${alarming ? color : "#000"}${alarming ? "aa" : "cc"}`,
        }}
      >
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{ background: `${color}1f`, color }}
        >
          <Icon size={18} strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <div className={`truncate text-[13px] font-semibold ${isMuted ? "text-slate-400" : "text-slate-100"}`}>{node.label}</div>
          <div className="truncate text-[11px] text-slate-400">
            {hourlyOnly
              ? teamDetail
                ? locale === "en"
                  ? "Hourly check"
                  : "Teste horário"
                : node.sub
              : node.sub}
          </div>
        </div>
        {openCount > 0 ? (
          <span
            className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-slate-950 shadow-lg"
            style={{ background: color }}
          >
            {openCount}
          </span>
        ) : null}
        {status && !isActor ? (
          <span className="absolute bottom-2 right-2 h-1.5 w-1.5 rounded-full" style={{ background: color }} aria-hidden />
        ) : null}
      </div>
      <Handle type="source" position={Position.Bottom} className="!opacity-0" />
    </div>
  );
}

export const BalloonNode = memo(BalloonNodeImpl);
