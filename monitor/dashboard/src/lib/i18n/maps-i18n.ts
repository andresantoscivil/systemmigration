import { SYSTEM_MAPS, type MapNode, type SystemMap } from "../maps";
import type { MonitorLocale } from "../locale-types";
import type { SystemId } from "../types";

type NodeText = Pick<MapNode, "label" | "sub" | "about">;

const TAGLINE_EN: Record<SystemId, string> = {
  igsystem: "Instagram account dashboard: views, lander clicks, and subscribers",
  "content-pipeline": "Production line: ERP, GPU copies, packs, Drive, and phone farm",
};

const NODES_EN: Record<SystemId, Record<string, NodeText>> = {
  igsystem: {
    users: { label: "Managers and VAs", sub: "browser", about: "People who open the dashboard and read colors on the spreadsheet." },
    watchdog: { label: "Watchdog", sub: "restarts every 30 s", about: "HivePipeline-Watchdog task: restarts web, worker, and tunnel if a process disappears." },
    cloudflare: { label: "Cloudflare", sub: "public HTTPS", about: "Public entry to the dashboard." },
    worker: { label: "Worker (supervisor)", sub: "10 s tick, one run at a time", about: "Process that runs the daily collection at 08:00 BRT and manual runs." },
    cloudflared: { label: "cloudflared", sub: "hive-instagram tunnel", about: "Tunnel from the public URL to the server." },
    tikhub: { label: "TikHub", sub: "Instagram data", about: "API that fetches Instagram profiles, reels, and posts." },
    mls: { label: "mylocalsocials", sub: "lander clicks", about: "Lander and OnlyFans button clicks." },
    erp: { label: "Alias ERP", sub: "subs and OF revenue", about: "Subscribers and revenue per tracking link." },
    sheets: { label: "Google Sheets", sub: "22 tabs", about: "Model spreadsheets: account source and color destination." },
    web: { label: "Web Next.js", sub: "local service", about: "Dashboard site on the server." },
    db: { label: "SQLite igsystem.db", sub: "WAL mode", about: "Database with accounts, reels, daily metrics, and runs." },
  },
  "content-pipeline": {
    users: { label: "Operators", sub: "browser", about: "People who use the portal to create batches and shipments." },
    xm: { label: "X machine", sub: "external distribution", about: "Machine that picks up ready shipments for X/Twitter via API." },
    watchdog: { label: "Watchdog", sub: "restarts every 30 s", about: "Restarts the 4 services and tunnels if a port stops listening." },
    cf: { label: "Cloudflare", sub: "public HTTPS", about: "Public entry to the portal." },
    tun: { label: "Legacy tunnel", sub: "carries live traffic", about: "Older Cloudflare tunnel (PhoneCupid) still carrying traffic." },
    tunNew: { label: "New tunnel", sub: "hive-pipeline, awaiting DNS", about: "New tunnel ready, waiting for DNS cutover." },
    portal: { label: "Portal", sub: "login + proxy", about: "Authenticates and proxies to other services." },
    pm: { label: "pack_manage", sub: "stopped", about: "Pack deletion service; intentionally down." },
    auto: { label: "automation", sub: "stopped", about: "Automatic planner; down." },
    api: { label: "Pipeline API", sub: "ERP, batches, claims", about: "Production core: catalog, batches on washer, copies." },
    ship: { label: "Shipping", sub: "packs + upload", about: "Builds shipments and uploads to Drive." },
    farm: { label: "Farm Bridge", sub: "push to phones", about: "Delivers shipment links to each farm phone." },
    erp: { label: "ERP Alias", sub: "catalog + S3", about: "Source of original model videos." },
    washer: { label: "Washer", sub: "RunPod GPU", about: "Generates unique video copies on GPU." },
    pdb: { label: "pipeline.db", sub: "batches, copies, claims", about: "Main production database." },
    sdb: { label: "shipping-packs", sub: "shipments, uploads", about: "Shipments and upload queue database." },
    drive: { label: "Google Drive", sub: "packs and shipments", about: "Where packs and shipments sit for phones to download." },
    fdb: { label: "farm-bridge.db", sub: "deliveries", about: "Deliveries and phone activity database." },
    farmext: { label: "Phone farm", sub: "phones posting", about: "Farm panel that receives links and triggers posts." },
  },
};

export function getLocalizedSystemMap(system: SystemId, locale: MonitorLocale): SystemMap {
  const base = SYSTEM_MAPS[system];
  if (locale === "pt") return base;
  const patch = NODES_EN[system];
  return {
    ...base,
    tagline: TAGLINE_EN[system],
    nodes: base.nodes.map((n) => ({ ...n, ...patch[n.id] })),
  };
}

export function getLocalizedMaps(locale: MonitorLocale): Record<SystemId, SystemMap> {
  return {
    igsystem: getLocalizedSystemMap("igsystem", locale),
    "content-pipeline": getLocalizedSystemMap("content-pipeline", locale),
  };
}