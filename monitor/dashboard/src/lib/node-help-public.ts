import type { MonitorLocale } from "./locale-types";
import { PUBLIC_HELP_EN } from "./i18n/help-en";
import type { SystemId } from "./types";
import type { NodeHelp } from "./node-help-types";

/** Safe for the public JS bundle — only short role descriptions, no paths or secret names. */
const PUBLIC: Record<string, Pick<NodeHelp, "what">> = {
  "igsystem:users": { what: "Pessoas que abrem o dashboard no navegador e leem as cores nas planilhas. Não roda no servidor." },
  "igsystem:watchdog": { what: "Tarefa agendada que verifica web, worker e túnel e religa se sumirem." },
  "igsystem:cloudflare": { what: "Entrada HTTPS pública do dashboard; o tráfego chega aqui antes do túnel no servidor." },
  "igsystem:worker": {
    what: "Processo que executa a coleta (runs diárias e manuais): APIs externas e gravação nas planilhas.",
  },
  "igsystem:cloudflared": { what: "Cliente de túnel que leva o HTTPS público até o web local." },
  "igsystem:tikhub": { what: "API externa de dados do Instagram; o worker chama, o site não fala direto." },
  "igsystem:mls": { what: "API mylocalsocials para cliques no lander e botões OnlyFans." },
  "igsystem:erp": { what: "Alias ERP: assinantes e receita por link de rastreio." },
  "igsystem:sheets": { what: "Google Sheets: abas dos modelos e destino das cores da coleta." },
  "igsystem:web": { what: "Dashboard Next.js local; gestores veem métricas e disparam runs." },
  "igsystem:db": { what: "SQLite com contas, reels, métricas e histórico de runs." },
  "content-pipeline:users": { what: "Operadores que usam o portal no navegador para batches e shipments." },
  "content-pipeline:xm": { what: "Máquina externa que consome shipments para distribuição no X/Twitter." },
  "content-pipeline:watchdog": { what: "Religa API, portal, shipping, farm e túneis se algo parar." },
  "content-pipeline:cf": { what: "Entrada HTTPS pública do portal." },
  "content-pipeline:tun": { what: "Túnel Cloudflare legado por onde o tráfego real ainda passa." },
  "content-pipeline:tunNew": { what: "Túnel novo conectado; aguardando troca de DNS." },
  "content-pipeline:portal": { what: "Login na borda: autentica e faz proxy para API, shipping e farm." },
  "content-pipeline:pm": { what: "pack_manage: apagar packs. Hoje parado de propósito." },
  "content-pipeline:auto": { what: "automation: planejador automático. Hoje parado." },
  "content-pipeline:api": { what: "Pipeline API: catálogo ERP, batches no washer, claims e cópias." },
  "content-pipeline:ship": { what: "Monta shipments, valida estoque e envia para o Google Drive." },
  "content-pipeline:farm": { what: "Farm Bridge envia o link do shipment para cada telefone da farm." },
  "content-pipeline:erp": { what: "Fonte de vídeos originais e catálogo no ERP Alias + S3." },
  "content-pipeline:washer": { what: "Serviço GPU que gera cópias únicas dos vídeos." },
  "content-pipeline:pdb": { what: "SQLite pipeline.db: batches, cópias, claims." },
  "content-pipeline:sdb": { what: "SQLite shipping-packs: shipments e fila de upload." },
  "content-pipeline:drive": { what: "Google Drive onde packs e shipments ficam para download nos telefones." },
  "content-pipeline:fdb": { what: "SQLite farm-bridge: entregas e atividade dos telefones." },
  "content-pipeline:farmext": { what: "Painel externo da phone farm que recebe links e dispara posts." },
};

export function getPublicNodeHelp(system: SystemId, nodeId: string, locale: MonitorLocale = "pt"): NodeHelp | null {
  const key = `${system}:${nodeId}`;
  const base = locale === "en" ? PUBLIC_HELP_EN[key] : PUBLIC[key];
  return base ? { what: base.what } : null;
}