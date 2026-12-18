import type { NodeHelp } from "../node-help-types";

export const PUBLIC_HELP_EN: Record<string, Pick<NodeHelp, "what">> = {
  "igsystem:users": { what: "People who open the dashboard in the browser and read colors on spreadsheets. Does not run on the server." },
  "igsystem:watchdog": { what: "Scheduled task that checks web, worker, and tunnel and restarts them if missing." },
  "igsystem:cloudflare": { what: "Public HTTPS entry to the dashboard; traffic hits here before the tunnel on the server." },
  "igsystem:worker": { what: "Process that runs collection (daily and manual runs): external APIs and spreadsheet writes." },
  "igsystem:cloudflared": { what: "Tunnel client that carries public HTTPS to the local web app." },
  "igsystem:tikhub": { what: "External Instagram data API; the worker calls it, not the site directly." },
  "igsystem:mls": { what: "mylocalsocials API for lander and OnlyFans button clicks." },
  "igsystem:erp": { what: "Alias ERP: subscribers and revenue per tracking link." },
  "igsystem:sheets": { what: "Google Sheets: model tabs and destination for collection colors." },
  "igsystem:web": { what: "Local Next.js dashboard; managers see metrics and trigger runs." },
  "igsystem:db": { what: "SQLite with accounts, reels, metrics, and run history." },
  "content-pipeline:users": { what: "Operators who use the portal in the browser for batches and shipments." },
  "content-pipeline:xm": { what: "External machine that consumes shipments for X/Twitter distribution." },
  "content-pipeline:watchdog": { what: "Restarts API, portal, shipping, farm, and tunnels if something stops." },
  "content-pipeline:cf": { what: "Public HTTPS entry to the portal." },
  "content-pipeline:tun": { what: "Legacy Cloudflare tunnel still carrying real traffic." },
  "content-pipeline:tunNew": { what: "New tunnel connected; awaiting DNS cutover." },
  "content-pipeline:portal": { what: "Edge login: authenticates and proxies to API, shipping, and farm." },
  "content-pipeline:pm": { what: "pack_manage: delete packs. Intentionally stopped today." },
  "content-pipeline:auto": { what: "automation: automatic planner. Stopped today." },
  "content-pipeline:api": { what: "Pipeline API: ERP catalog, batches on washer, claims and copies." },
  "content-pipeline:ship": { what: "Builds shipments, validates stock, and sends to Google Drive." },
  "content-pipeline:farm": { what: "Farm Bridge sends each phone the shipment link." },
  "content-pipeline:erp": { what: "Source of original videos and catalog on Alias ERP + S3." },
  "content-pipeline:washer": { what: "GPU service that generates unique video copies." },
  "content-pipeline:pdb": { what: "SQLite pipeline.db: batches, copies, claims." },
  "content-pipeline:sdb": { what: "SQLite shipping-packs: shipments and upload queue." },
  "content-pipeline:drive": { what: "Google Drive where packs and shipments sit for phone download." },
  "content-pipeline:fdb": { what: "SQLite farm-bridge: deliveries and phone activity." },
  "content-pipeline:farmext": { what: "External phone farm panel that receives links and triggers posts." },
};

export function serviceAccountExtraEn(email: string): string {
  return `Service account (email): ${email}`;
}