import type { NodeState, SystemId } from "./types";

export interface NodeHelp {
  /** O que é e o que faz no dia a dia */
  what: string;
  /** Qual processo no servidor usa (quando aplicável) */
  process?: string;
  /** Arquivo / variável da chave — nunca o valor */
  credential?: string;
  extra?: string;
}

const HELP: Record<string, NodeHelp> = {
  "igsystem:users": {
    what: "Pessoas que abrem o dashboard no navegador e leem as cores nas planilhas. Não roda no servidor.",
  },
  "igsystem:watchdog": {
    what: "Tarefa agendada do Windows que a cada 30 s verifica se web, worker e túnel estão vivos e religa se sumirem.",
    process: "HivePipeline-Watchdog (Scheduled Task)",
  },
  "igsystem:cloudflare": {
    what: "Entrada HTTPS pública do dashboard; o tráfego chega aqui antes do túnel no servidor.",
  },
  "igsystem:worker": {
    what: "Processo Node que executa a coleta (run diária ~08:00 BRT e runs manuais): Instagram via TikHub, MLS, ERP e gravação nas planilhas.",
    process: "igsystem worker (supervisor, tick 10 s, uma run por vez)",
    credential: "Usa TIKHUB_KEY, MLS_API_KEY, ALIAS_API_KEY no .env e a conta Google em secrets\\google-service-account.json (GOOGLE_SERVICE_ACCOUNT_FILE) para Sheets.",
  },
  "igsystem:cloudflared": {
    what: "Cliente cloudflared que mantém o túnel até o Cloudflare; leva o HTTPS público até o web local.",
    process: "cloudflared (túnel hive-instagram)",
  },
  "igsystem:tikhub": {
    what: "API externa que busca dados do Instagram (perfis, reels, posts). O worker chama; o site não fala direto.",
    process: "Chamado pelo worker",
    credential: "TIKHUB_KEY e TIKHUB_BASE_URL no .env do igsystem",
  },
  "igsystem:mls": {
    what: "API mylocalsocials para cliques no lander e botões OnlyFans.",
    process: "Chamado pelo worker",
    credential: "MLS_API_KEY e MLS_BASE_URL no .env",
  },
  "igsystem:erp": {
    what: "Alias ERP: assinantes e receita por link de rastreio.",
    process: "Chamado pelo worker",
    credential: "ALIAS_API_KEY e ALIAS_BASE_URL no .env",
  },
  "igsystem:sheets": {
    what: "Google Sheets: 22 abas com contas dos modelos e destino das cores da coleta. Sem leitura aqui a run não pinta planilha.",
    process: "Chamado pelo worker na coleta",
    credential:
      "Conta de serviço em C:\\Hive\\igsystem\\secrets\\google-service-account.json (variável GOOGLE_SERVICE_ACCOUNT_FILE). Só o e-mail client_email é exibido no mapa; a chave privada nunca sai do servidor.",
  },
  "igsystem:web": {
    what: "Dashboard Next.js servido localmente; gestores veem métricas e disparam runs.",
    process: "Site igsystem (porta local 3200 atrás do túnel)",
  },
  "igsystem:db": {
    what: "SQLite com contas, reels, métricas e histórico de runs.",
    process: "Lido/gravado pelo worker e pelo web",
  },
  "content-pipeline:users": { what: "Operadores que usam o portal no navegador para batches e shipments." },
  "content-pipeline:xm": { what: "Máquina externa que consome shipments prontos para distribuição no X/Twitter via API." },
  "content-pipeline:watchdog": {
    what: "Religa API, portal, shipping, farm e túneis se a porta parar de responder.",
    process: "Watchdog do Content Pipeline",
  },
  "content-pipeline:cf": { what: "Entrada HTTPS pública do portal." },
  "content-pipeline:tun": { what: "Túnel Cloudflare legado por onde o tráfego real ainda passa." },
  "content-pipeline:tunNew": { what: "Túnel novo já conectado; aguardando troca de DNS para receber tráfego." },
  "content-pipeline:portal": {
    what: "Único serviço com login na borda: autentica e faz proxy para API, shipping e farm.",
    process: "Portal (porta local 8871)",
  },
  "content-pipeline:pm": { what: "pack_manage: apagar packs. Hoje parado de propósito." },
  "content-pipeline:auto": { what: "automation: planejador automático. Hoje parado." },
  "content-pipeline:api": {
    what: "Pipeline API: catálogo ERP, batches no washer, claims e cópias.",
    process: "Serviço principal (porta local 8865)",
    credential: "secrets.json (ERP, washer), distribution-key.txt",
  },
  "content-pipeline:ship": {
    what: "Monta shipments de 3 dias, valida estoque e envia para o Google Drive.",
    process: "Shipping service (porta local 8873)",
  },
  "content-pipeline:farm": {
    what: "Farm Bridge envia o link do shipment para cada telefone da farm.",
    process: "Farm Bridge (porta local 8867)",
    credential: "farm-session.json (cookie farm_auth)",
  },
  "content-pipeline:erp": {
    what: "Fonte de vídeos originais e catálogo no ERP Alias + S3.",
    credential: "secrets.json: erp_base, erp_key",
  },
  "content-pipeline:washer": {
    what: "Serviço GPU (RunPod/variants) que gera cópias únicas dos vídeos.",
    credential: "secrets.json: variant_base, variant_token",
  },
  "content-pipeline:pdb": { what: "SQLite pipeline.db: batches, cópias, claims." },
  "content-pipeline:sdb": { what: "SQLite shipping-packs: shipments e fila de upload." },
  "content-pipeline:drive": {
    what: "Google Drive onde packs e shipments ficam para download nos telefones.",
    process: "Shipping e API enviam arquivos",
    credential:
      "google-service-account.env com GOOGLE_SA_CLIENT_EMAIL e GOOGLE_SA_PRIVATE_KEY (só o e-mail aparece no mapa).",
  },
  "content-pipeline:fdb": { what: "SQLite farm-bridge: entregas e atividade dos telefones." },
  "content-pipeline:farmext": { what: "Painel externo da phone farm que recebe links e dispara posts." },
};

function publicCredential(text: string): string {
  if (/C:\\Hive|secrets\\|\.env|google-service|service-account/i.test(text)) {
    return "Credenciais e caminhos no servidor Windows (detalhe com login da equipe).";
  }
  return text;
}

export function getNodeHelp(
  system: SystemId,
  nodeId: string,
  nodeState?: NodeState,
  opts?: { teamDetail?: boolean },
): NodeHelp | null {
  const key = `${system}:${nodeId}`;
  const base = HELP[key];
  if (!base) return null;
  const teamDetail = opts?.teamDetail ?? true;
  const copy = { ...base };
  if (!teamDetail) {
    if (copy.credential) copy.credential = publicCredential(copy.credential);
    if (copy.process && /C:\\Hive/i.test(copy.process)) {
      copy.process = copy.process.replace(/C:\\Hive\\[^\s)]+/g, "servidor Hive");
    }
  } else if (nodeState?.saEmail && (nodeId === "sheets" || nodeId === "drive")) {
    copy.extra = `Conta de serviço (e-mail): ${nodeState.saEmail}`;
  }
  return copy;
}

export function formatHelpCard(help: NodeHelp): string {
  const lines = [help.what];
  if (help.process) lines.push(`Processo: ${help.process}`);
  if (help.credential) lines.push(`Chave/arquivo: ${help.credential}`);
  if (help.extra) lines.push(help.extra);
  return lines.join("\n\n");
}