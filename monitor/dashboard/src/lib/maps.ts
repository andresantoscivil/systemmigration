import type { SystemId } from "./types";

export type NodeKind = "actor" | "component" | "external" | "store" | "infra" | "muted";

export interface MapNode {
  id: string;
  label: string;
  sub: string;
  kind: NodeKind;
  icon: IconName;
  about: string;
  x: number;
  y: number;
}

export interface MapEdge {
  from: string;
  to: string;
  dashed?: boolean;
}

export interface SystemMap {
  id: SystemId;
  title: string;
  tagline: string;
  nodes: MapNode[];
  edges: MapEdge[];
}

export type IconName =
  | "users"
  | "bot"
  | "shield"
  | "cloud"
  | "cable"
  | "cpu"
  | "globe"
  | "database"
  | "sheet"
  | "mouse"
  | "receipt"
  | "server"
  | "package"
  | "smartphone"
  | "hard-drive"
  | "sparkles"
  | "pause"
  | "monitor";

const igsystem: SystemMap = {
  id: "igsystem",
  title: "IGsystem",
  tagline: "Dashboard de contas Instagram: views, cliques no lander e assinantes",
  nodes: [
    { id: "users", label: "Gestores e VAs", sub: "navegador", kind: "actor", icon: "users", about: "Quem abre o dashboard e consome as cores na planilha.", x: 360, y: 0 },
    { id: "watchdog", label: "Watchdog", sub: "relança a cada 30 s", kind: "infra", icon: "shield", about: "Tarefa HivePipeline-Watchdog: religa web, worker e túnel se o processo sumir.", x: 640, y: 0 },
    { id: "cloudflare", label: "Cloudflare", sub: "instagram.hivemarketingspace.com", kind: "external", icon: "cloud", about: "Endereço público do dashboard.", x: 360, y: 140 },
    { id: "worker", label: "Worker (supervisor)", sub: "tick 10 s, 1 run por vez", kind: "component", icon: "bot", about: "Processo que roda a coleta diária às 08:00 BRT e as runs manuais.", x: 640, y: 140 },
    { id: "cloudflared", label: "cloudflared", sub: "túnel hive-instagram", kind: "infra", icon: "cable", about: "Túnel que leva o endereço público até o servidor.", x: 40, y: 290 },
    { id: "tikhub", label: "TikHub", sub: "dados do Instagram", kind: "external", icon: "globe", about: "API que busca perfis, reels e posts do Instagram.", x: 310, y: 290 },
    { id: "mls", label: "mylocalsocials", sub: "cliques no lander", kind: "external", icon: "mouse", about: "Cliques no lander e nos botões OnlyFans.", x: 580, y: 290 },
    { id: "erp", label: "Alias ERP", sub: "subs e receita OF", kind: "external", icon: "receipt", about: "Assinantes e receita por link de rastreio.", x: 850, y: 290 },
    { id: "sheets", label: "Google Sheets", sub: "22 abas", kind: "external", icon: "sheet", about: "Planilhas dos modelos: fonte das contas e destino das cores.", x: 1120, y: 290 },
    { id: "web", label: "Web Next.js", sub: "127.0.0.1:3200", kind: "component", icon: "monitor", about: "O site do dashboard servido no servidor.", x: 500, y: 440 },
    { id: "db", label: "SQLite igsystem.db", sub: "modo WAL", kind: "store", icon: "database", about: "Banco com contas, reels, métricas diárias e runs.", x: 500, y: 590 },
  ],
  edges: [
    { from: "users", to: "cloudflare" },
    { from: "cloudflare", to: "cloudflared" },
    { from: "watchdog", to: "cloudflared", dashed: true },
    { from: "watchdog", to: "worker", dashed: true },
    { from: "worker", to: "tikhub" },
    { from: "worker", to: "mls" },
    { from: "worker", to: "erp" },
    { from: "worker", to: "sheets" },
    { from: "cloudflared", to: "web" },
    { from: "worker", to: "db" },
    { from: "web", to: "db" },
  ],
};

const contentPipeline: SystemMap = {
  id: "content-pipeline",
  title: "Content Pipeline",
  tagline: "Linha de produção: ERP, cópias na GPU, packs, Drive e phone farm",
  nodes: [
    { id: "users", label: "Operadores", sub: "navegador", kind: "actor", icon: "users", about: "Quem usa o portal para criar batches e shipments.", x: 400, y: 0 },
    { id: "xm", label: "Máquina X", sub: "distribuição externa", kind: "actor", icon: "server", about: "Máquina que pega shipments prontos para o X/Twitter pela API.", x: 860, y: 0 },
    { id: "watchdog", label: "Watchdog", sub: "relança a cada 30 s", kind: "infra", icon: "shield", about: "Religa os 4 serviços e os túneis se a porta parar de escutar.", x: 1320, y: 0 },
    { id: "cf", label: "Cloudflare", sub: "pipeline.hivemarketingspace.com", kind: "external", icon: "cloud", about: "Endereço público do portal.", x: 630, y: 130 },
    { id: "tun", label: "Túnel legado", sub: "leva o tráfego real", kind: "infra", icon: "cable", about: "Túnel antigo (PhoneCupid) por onde o tráfego ainda passa.", x: 400, y: 260 },
    { id: "tunNew", label: "Túnel novo", sub: "hive-pipeline, aguardando DNS", kind: "muted", icon: "cable", about: "Túnel novo, pronto, esperando a troca de DNS.", x: 860, y: 260 },
    { id: "portal", label: "Portal :8871", sub: "login + reverse proxy", kind: "component", icon: "shield", about: "Única porta pública: faz login e repassa para os outros serviços.", x: 630, y: 390 },
    { id: "pm", label: "pack_manage :8870", sub: "parado", kind: "muted", icon: "pause", about: "Serviço de apagar packs; fora do ar.", x: 1090, y: 390 },
    { id: "auto", label: "automation :8872", sub: "parado", kind: "muted", icon: "pause", about: "Planejador automático; fora do ar (aba Automation dá 502).", x: 1320, y: 390 },
    { id: "api", label: "Pipeline API :8865", sub: "ERP, batches, claims", kind: "component", icon: "cpu", about: "Cérebro da produção: catálogo, batches no washer e cópias.", x: 170, y: 530 },
    { id: "ship", label: "Shipping :8873", sub: "3-day packs + upload", kind: "component", icon: "package", about: "Monta shipments de 3 dias e sobe para o Drive.", x: 630, y: 530 },
    { id: "farm", label: "Farm Bridge :8867", sub: "push para telefones", kind: "component", icon: "smartphone", about: "Entrega o link do shipment para cada telefone da farm.", x: 1205, y: 530 },
    { id: "erp", label: "ERP Alias", sub: "catálogo + S3", kind: "external", icon: "receipt", about: "Fonte dos vídeos originais das models.", x: -60, y: 680 },
    { id: "washer", label: "Washer", sub: "GPU RunPod", kind: "external", icon: "sparkles", about: "Gera as cópias únicas dos vídeos em GPU.", x: 170, y: 680 },
    { id: "pdb", label: "pipeline.db", sub: "batches, cópias, claims", kind: "store", icon: "database", about: "Banco principal da produção.", x: 400, y: 680 },
    { id: "sdb", label: "shipping-packs", sub: "shipments, uploads", kind: "store", icon: "database", about: "Banco dos shipments e da fila de upload.", x: 630, y: 680 },
    { id: "drive", label: "Google Drive", sub: "packs e shipments", kind: "external", icon: "hard-drive", about: "Onde os packs e shipments ficam para os telefones baixarem.", x: 860, y: 680 },
    { id: "fdb", label: "farm-bridge.db", sub: "entregas", kind: "store", icon: "database", about: "Banco das entregas e da atividade dos telefones.", x: 1090, y: 680 },
    { id: "farmext", label: "Phone farm", sub: "telefones postando", kind: "external", icon: "smartphone", about: "Painel da farm que recebe o link e faz os telefones postarem.", x: 1320, y: 680 },
  ],
  edges: [
    { from: "users", to: "cf" },
    { from: "xm", to: "cf" },
    { from: "cf", to: "tun" },
    { from: "cf", to: "tunNew", dashed: true },
    { from: "tun", to: "portal" },
    { from: "tunNew", to: "portal", dashed: true },
    { from: "watchdog", to: "portal", dashed: true },
    { from: "portal", to: "pm", dashed: true },
    { from: "portal", to: "auto", dashed: true },
    { from: "portal", to: "api" },
    { from: "portal", to: "ship" },
    { from: "portal", to: "farm" },
    { from: "api", to: "erp" },
    { from: "api", to: "washer" },
    { from: "api", to: "pdb" },
    { from: "ship", to: "pdb" },
    { from: "ship", to: "sdb" },
    { from: "ship", to: "drive" },
    { from: "farm", to: "fdb" },
    { from: "farm", to: "farmext" },
  ],
};

export const SYSTEM_MAPS: Record<SystemId, SystemMap> = {
  igsystem,
  "content-pipeline": contentPipeline,
};

export const SYSTEM_ORDER: SystemId[] = ["igsystem", "content-pipeline"];
