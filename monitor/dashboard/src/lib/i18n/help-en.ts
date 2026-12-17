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

export const TEAM_HELP_EN: Record<string, NodeHelp> = {
  "igsystem:users": { what: "People who open the dashboard in the browser and read colors on spreadsheets. Does not run on the server." },
  "igsystem:watchdog": {
    what: "Windows scheduled task every 30 s checks web, worker, and tunnel and restarts if missing.",
    process: "HivePipeline-Watchdog (Scheduled Task)",
  },
  "igsystem:cloudflare": { what: "Public HTTPS entry to the dashboard; traffic hits here before the tunnel on the server." },
  "igsystem:worker": {
    what: "Node process runs collection (daily ~08:00 BRT and manual runs): Instagram via TikHub, MLS, ERP, spreadsheet writes.",
    process: "igsystem worker (supervisor, 10 s tick, one run at a time)",
    credential:
      "Uses TIKHUB_KEY, MLS_API_KEY, ALIAS_API_KEY in .env and Google account in secrets\\google-service-account.json (GOOGLE_SERVICE_ACCOUNT_FILE) for Sheets.",
  },
  "igsystem:cloudflared": {
    what: "cloudflared client keeps the tunnel to Cloudflare; carries public HTTPS to local web.",
    process: "cloudflared (hive-instagram tunnel)",
  },
  "igsystem:tikhub": {
    what: "External API for Instagram data (profiles, reels, posts). Worker calls it; site does not.",
    process: "Called by worker",
    credential: "TIKHUB_KEY and TIKHUB_BASE_URL in igsystem .env",
  },
  "igsystem:mls": {
    what: "mylocalsocials API for lander and OnlyFans clicks.",
    process: "Called by worker",
    credential: "MLS_API_KEY and MLS_BASE_URL in .env",
  },
  "igsystem:erp": {
    what: "Alias ERP: subscribers and revenue per tracking link.",
    process: "Called by worker",
    credential: "ALIAS_API_KEY and ALIAS_BASE_URL in .env",
  },
  "igsystem:sheets": {
    what: "Google Sheets: 22 tabs with model accounts and collection color destination. Without read access the run cannot paint the sheet.",
    process: "Called by worker during collection",
    credential:
      "Service account at C:\\Hive\\igsystem\\secrets\\google-service-account.json (GOOGLE_SERVICE_ACCOUNT_FILE). Only client_email is shown on the map; private key never leaves the server.",
  },
  "igsystem:web": {
    what: "Next.js dashboard served locally; managers see metrics and trigger runs.",
    process: "igsystem site (local port 3200 behind tunnel)",
  },
  "igsystem:db": { what: "SQLite with accounts, reels, metrics, and run history.", process: "Read/written by worker and web" },
  "content-pipeline:users": { what: "Operators who use the portal in the browser for batches and shipments." },
  "content-pipeline:xm": { what: "External machine that consumes ready shipments for X/Twitter via API." },
  "content-pipeline:watchdog": {
    what: "Restarts API, portal, shipping, farm, and tunnels if a port stops responding.",
    process: "Content Pipeline watchdog",
  },
  "content-pipeline:cf": { what: "Public HTTPS entry to the portal." },
  "content-pipeline:tun": { what: "Legacy Cloudflare tunnel still carrying real traffic." },
  "content-pipeline:tunNew": { what: "New tunnel connected; awaiting DNS to receive traffic." },
  "content-pipeline:portal": {
    what: "Only edge login service: authenticates and proxies to API, shipping, and farm.",
    process: "Portal (local port 8871)",
  },
  "content-pipeline:pm": { what: "pack_manage: delete packs. Intentionally stopped." },
  "content-pipeline:auto": { what: "automation: automatic planner. Stopped." },
  "content-pipeline:api": {
    what: "Pipeline API: ERP catalog, batches on washer, claims and copies.",
    process: "Main service (local port 8865)",
    credential: "secrets.json (ERP, washer), distribution-key.txt",
  },
  "content-pipeline:ship": {
    what: "Builds 3-day shipments, validates stock, sends to Google Drive.",
    process: "Shipping service (local port 8873)",
  },
  "content-pipeline:farm": {
    what: "Farm Bridge sends each phone the shipment link.",
    process: "Farm Bridge (local port 8867)",
    credential: "farm-session.json (farm_auth cookie)",
  },
  "content-pipeline:erp": { what: "Source of original videos and catalog on Alias ERP + S3.", credential: "secrets.json: erp_base, erp_key" },
  "content-pipeline:washer": {
    what: "GPU service (RunPod/variants) generating unique video copies.",
    credential: "secrets.json: variant_base, variant_token",
  },
  "content-pipeline:pdb": { what: "SQLite pipeline.db: batches, copies, claims." },
  "content-pipeline:sdb": { what: "SQLite shipping-packs: shipments and upload queue." },
  "content-pipeline:drive": {
    what: "Google Drive where packs and shipments sit for phone download.",
    process: "Shipping and API upload files",
    credential: "google-service-account.env with GOOGLE_SA_CLIENT_EMAIL and GOOGLE_SA_PRIVATE_KEY (only email on map).",
  },
  "content-pipeline:fdb": { what: "SQLite farm-bridge: deliveries and phone activity." },
  "content-pipeline:farmext": { what: "External phone farm panel receiving links and triggering posts." },
};

export function serviceAccountExtraEn(email: string): string {
  return `Service account (email): ${email}`;
}