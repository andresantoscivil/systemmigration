import type { MonitorLocale } from "./locale-types";

/** Static scan/merge/redact phrases (full string match after trim). */
export const SCAN_EXACT_PT: Record<string, string> = {
  "Tudo normal.": "All clear.",
  "Site respondendo em 127.0.0.1:3200.": "Site responding at 127.0.0.1:3200.",
  "O processo do site não está rodando; o watchdog deve religar em até 30 s.":
    "The site process is not running; the watchdog should restart it within 30 s.",
  "O processo do worker não está rodando: nenhuma coleta vai acontecer.":
    "The worker process is not running: no collection will happen.",
  "Worker vivo e aguardando a próxima run.": "Worker alive and waiting for the next run.",
  "A chave do Google foi recusada (invalid_grant): a coleta diária não consegue ler as planilhas.":
    "Google key rejected (invalid_grant): the daily collection cannot read spreadsheets.",
  "A chave do Google foi aceita: as planilhas podem ser lidas.": "Google key accepted: spreadsheets can be read.",
  "A chave do Google foi recusada: a coleta diária não consegue ler as planilhas.":
    "Google key rejected: the daily collection cannot read spreadsheets.",
  "Chave da TikHub não encontrada no .env.": "TikHub key not found in .env.",
  "A chave da TikHub está inativa ou a conta foi bloqueada.": "TikHub key inactive or account blocked.",
  "Landers encontrados para as contas ativas.": "Landers found for active accounts.",
  "Conta Google Sheets (sem teste de token nesta varredura).": "Google Sheets account (no token test this scan).",
  "Conta Google Drive (sem teste de token nesta varredura).": "Google Drive account (no token test this scan).",
  "Túnel novo conectado, aguardando a troca de DNS.": "New tunnel connected, awaiting DNS cutover.",
  "Túnel novo desconectado (não leva tráfego ainda).": "New tunnel disconnected (not carrying traffic yet).",
  "O endereço público respondeu normalmente.": "The public URL responded normally.",
  "Watchdog rodando.": "Watchdog running.",
  "O watchdog não está rodando: se algo cair, ninguém religa.":
    "Watchdog is not running: if something fails, nothing will restart it.",
  "Uploads para o Drive sem erro nas últimas 24 h.": "Drive uploads with no errors in the last 24 h.",
  "Nenhum vídeo original faltando nas últimas 24 h.": "No missing original videos in the last 24 h.",
  "Nenhum telefone postou nas últimas 24 h.": "No phone posted in the last 24 h.",
  "Os logs do Content Pipeline foram reiniciados (RESTART_STACK ou reinício manual).":
    "Content Pipeline logs were reset (RESTART_STACK or manual restart).",
  "A chave do Google Drive foi recusada: uploads e entregas vão parar.":
    "Google Drive key rejected: uploads and deliveries will stop.",
  "Google Drive.": "Google Drive (account).",
  "Há um alerta neste componente; abra com login da equipe ou use a janelinha no Windows.":
    "There is an alert on this component; sign in with your team or use the Windows strip.",
  "Sem leitura recente.": "No recent read.",
  "Há alertas abertos (detalhe restrito).": "Open alerts (details restricted).",
  "Aguardando a primeira varredura.": "Waiting for the first scan.",
  "Alerta neste componente.": "Alert on this component.",
  "não foi possível ler o arquivo ao vivo": "could not read the live file",
  "state.json em formato inesperado": "state.json in unexpected format",
};

type Pattern = { re: RegExp; en: (m: RegExpMatchArray) => string };

const PATTERNS: Pattern[] = [
  {
    re: /^Não consegui verificar \(([^)]+)\)\.$/,
    en: (m) => `Could not verify (${m[1]}).`,
  },
  {
    re: /^O site local não respondeu \(([^)]+)\)\.$/,
    en: (m) => `Local site did not respond (${m[1]}).`,
  },
  {
    re: /^A run #(\d+) está travada: sem sinal de vida há (\d+) min\.$/,
    en: (m) => `Run #${m[1]} is stalled: no heartbeat for ${m[2]} min.`,
  },
  {
    re: /^Run #(\d+) em andamento: (\d+)\/(\d+) contas \((\d+) com falha\)\.$/,
    en: (m) => `Run #${m[1]} in progress: ${m[2]}/${m[3]} accounts (${m[4]} failed).`,
  },
  {
    re: /^Nenhuma coleta agendada nas últimas (\d+) h\.$/,
    en: (m) => `No scheduled collection in the last ${m[1]} h.`,
  },
  {
    re: /^A run agendada #(\d+) falhou e não coletou nada: a chave do Google foi recusada\.$/,
    en: (m) => `Scheduled run #${m[1]} failed and collected nothing: Google key rejected.`,
  },
  {
    re: /^A run agendada #(\d+) falhou sem fazer nenhuma chamada ao Instagram\.$/,
    en: (m) => `Scheduled run #${m[1]} failed without any Instagram API calls.`,
  },
  {
    re: /^A run agendada #(\d+) falhou\.$/,
    en: (m) => `Scheduled run #${m[1]} failed.`,
  },
  {
    re: /^A run #(\d+) terminou com (\d+) de (\d+) contas falhando \((\d+)%\)\.$/,
    en: (m) => `Run #${m[1]} finished with ${m[2]} of ${m[3]} accounts failing (${m[4]}%).`,
  },
  {
    re: /^Última coleta: (\d+) de (\d+) contas lidas\.$/,
    en: (m) => `Last collection: ${m[1]} of ${m[2]} accounts read.`,
  },
  {
    re: /^(\d+) contas ativas sem lander encontrado no mylocalsocials\.$/,
    en: (m) => `${m[1]} active accounts without a lander on mylocalsocials.`,
  },
  {
    re: /^A coleta de hoje gravou só (\d+) registros de reels \(normal: 11 a 15 mil\): o feed de reels pode estar quebrado\.$/,
    en: (m) => `Today's collection stored only ${m[1]} reel records (normal: 11–15k): the reel feed may be broken.`,
  },
  {
    re: /^O arquivo WAL está grande \(([^)]+)\); o banco pode estar sem checkpoint\.$/,
    en: (m) => `WAL file is large (${m[1]}); database may need checkpoint.`,
  },
  {
    re: /^Banco legível, ([^(]+) \(WAL ([^)]+)\)\.$/,
    en: (m) => `Database readable, ${m[1]} (WAL ${m[2]}).`,
  },
  {
    re: /^Banco legível \(([^)]+)\)\.$/,
    en: (m) => `Database readable (${m[1]}).`,
  },
  {
    re: /^A conta da TikHub não respondeu como esperado \(HTTP (\d+)\)\.$/,
    en: (m) => `TikHub account did not respond as expected (HTTP ${m[1]}).`,
  },
  {
    re: /^Saldo da TikHub baixo: (.+)\.$/,
    en: (m) => `Low TikHub balance: ${m[1]}.`,
  },
  {
    re: /^Conta TikHub ativa, (.+)\.$/,
    en: (m) => `TikHub account active, ${m[1]}.`,
  },
  {
    re: /^(.+) respondendo\.$/,
    en: (m) => `${m[1]} responding.`,
  },
  {
    re: /^(.+) não respondeu \(([^)]+)\); o watchdog deve religar em até 30 s\.$/,
    en: (m) => `${m[1]} did not respond (${m[2]}); watchdog should restart within 30 s.`,
  },
  {
    re: /^(.+) voltou a responder\.$/,
    en: (m) => `${m[1]} responding again.`,
  },
  {
    re: /^(.+) continua parado \(esperado\)\.$/,
    en: (m) => `${m[1]} still stopped (expected).`,
  },
  {
    re: /^(\d+) batches nas últimas 24 h\.$/,
    en: (m) => `${m[1]} batches in the last 24 h.`,
  },
  {
    re: /^(\d+) (batch|batches) (.+) nas últimas 24 h\.$/,
    en: (m) => `${m[1]} ${m[2]} ${translateBatchVerb(m[3])} in the last 24 h.`,
  },
  {
    re: /^Nenhum batch falhou nas últimas 24 h \((\d+) parciais\)\.$/,
    en: (m) => `No batches failed in the last 24 h (${m[1]} partial).`,
  },
  {
    re: /^(\d+) uploads para o Drive tiveram erro nas últimas 24 h\.$/,
    en: (m) => `${m[1]} Drive uploads errored in the last 24 h.`,
  },
  {
    re: /^(\d+) (shipment|shipments) esperando estoque há (\d+) h\.$/,
    en: (m) => `${m[1]} ${m[2]} waiting for stock for ${m[3]} h.`,
  },
  {
    re: /^(\d+) shipments prontos para entrega\.$/,
    en: (m) => `${m[1]} shipments ready for delivery.`,
  },
  {
    re: /^(\d+) entrega\(s\) sem confirmação da farm: conferir se o telefone recebeu o link\.$/,
    en: (m) => `${m[1]} delivery(ies) without farm confirmation: check whether the phone got the link.`,
  },
  {
    re: /^(\d+) entrega\(s\) falharam nas últimas 24 h\.$/,
    en: (m) => `${m[1]} delivery(ies) failed in the last 24 h.`,
  },
  {
    re: /^O painel da farm não é consultado há (\d+) min: o cookie de acesso pode ter expirado\.$/,
    en: (m) => `Farm panel not polled for ${m[1]} min: access cookie may have expired.`,
  },
  {
    re: /^(\d+) telefones postaram nas últimas 24 h\.$/,
    en: (m) => `${m[1]} phones posted in the last 24 h.`,
  },
  {
    re: /^O endereço público não está abrindo \(([^)]+)\)\.$/,
    en: (m) => `Public URL is not opening (${m[1]}).`,
  },
  {
    re: /^(Túnel|Túnel legado) conectado( \((\d+) conexões\))?\.$/,
    en: (m) => {
      const label = m[1] === "Túnel legado" ? "Legacy tunnel" : "Tunnel";
      return m[3] ? `${label} connected (${m[3]} connections).` : `${label} connected.`;
    },
  },
  {
    re: /^(Túnel|Túnel legado) desconectado: o site fica fora do ar até o watchdog religar\.$/,
    en: (m) => {
      const label = m[1] === "Túnel legado" ? "Legacy tunnel" : "Tunnel";
      return `${label} disconnected: site is offline until the watchdog restarts it.`;
    },
  },
  {
    re: /^(\d+) falhas? e (\d+) atenções?\.$/,
    en: (m) => `${m[1]} failure(s) and ${m[2]} warning(s).`,
  },
  {
    re: /^(\d+) falhas? e (\d+) atenção\.$/,
    en: (m) => `${m[1]} failure(s) and ${m[2]} warning(s).`,
  },
  {
    re: /^(\d+) falhas?\.$/,
    en: (m) => `${m[1]} failure(s).`,
  },
  {
    re: /^(\d+) atenção\.$/,
    en: (m) => `${m[1]} warning(s).`,
  },
  {
    re: /^(\d+) atenções\.$/,
    en: (m) => `${m[1]} warning(s).`,
  },
  {
    re: /^o arquivo ao vivo respondeu (\d+)$/,
    en: (m) => `live file returned HTTP ${m[1]}`,
  },
  {
    re: /^(.+): a chave do Google foi recusada\.$/,
    en: (m) => `${translateScanText(m[1], "en")}: Google key rejected.`,
  },
  // LOG_RULES templates
  { re: /^(\d+) erro\(s\) de Google Sheets no log do worker\.$/, en: (m) => `${m[1]} Google Sheets error(s) in worker log.` },
  { re: /^(\d+) erro\(s\) da TikHub no log do worker\.$/, en: (m) => `${m[1]} TikHub error(s) in worker log.` },
  {
    re: /^(\d+) lander\(s\) do mylocalsocials não encontrados\.$/,
    en: (m) => `${m[1]} mylocalsocials lander(s) not found.`,
  },
  { re: /^(\d+) erro\(s\) do Alias ERP no log do worker\.$/, en: (m) => `${m[1]} Alias ERP error(s) in worker log.` },
  { re: /^O worker registrou (\d+) erro\(s\) graves\.$/, en: (m) => `Worker logged ${m[1]} severe error(s).` },
  { re: /^O site registrou (\d+) erro\(s\)\.$/, en: (m) => `Site logged ${m[1]} error(s).` },
  { re: /^O túnel registrou (\d+) erro\(s\) de conexão\.$/, en: (m) => `Tunnel logged ${m[1]} connection error(s).` },
  { re: /^A Pipeline API registrou (\d+) erro\(s\)\.$/, en: (m) => `Pipeline API logged ${m[1]} error(s).` },
  {
    re: /^(\d+) erro\(s\) de comunicação com o washer\.$/,
    en: (m) => `${m[1]} washer communication error(s).`,
  },
  {
    re: /^O portal devolveu (\d+) erro\(s\) 5xx \(algum serviço interno não respondeu\)\.$/,
    en: (m) => `Portal returned ${m[1]} 5xx error(s) (an internal service did not respond).`,
  },
  { re: /^O portal registrou (\d+) exceção\(ões\)\.$/, en: (m) => `Portal logged ${m[1]} exception(s).` },
  { re: /^(\d+) erro\(s\) do Google Drive no shipping\.$/, en: (m) => `${m[1]} Google Drive error(s) in shipping.` },
  { re: /^O shipping registrou (\d+) erro\(s\)\.$/, en: (m) => `Shipping logged ${m[1]} error(s).` },
  { re: /^(\d+) falha\(s\) ao falar com o painel da farm\.$/, en: (m) => `${m[1]} failure(s) talking to the farm panel.` },
  { re: /^(\d+) entrega\(s\) ficaram sem confirmação\.$/, en: (m) => `${m[1]} delivery(ies) left unconfirmed.` },
  { re: /^A Farm Bridge registrou (\d+) exceção\(ões\)\.$/, en: (m) => `Farm Bridge logged ${m[1]} exception(s).` },
  {
    re: /^O watchdog precisou religar (\d+) serviço\(s\): algo caiu\.$/,
    en: (m) => `Watchdog had to restart ${m[1]} service(s): something crashed.`,
  },
  { re: /^O watchdog registrou (\d+) erro\(s\)\.$/, en: (m) => `Watchdog logged ${m[1]} error(s).` },
  {
    re: /^(\d+) requisições abortadas no túnel legado \(lentidão no portal\)\.$/,
    en: (m) => `${m[1]} requests aborted on legacy tunnel (portal slowness).`,
  },
  { re: /^O túnel legado registrou (\d+) erro\(s\) de conexão\.$/, en: (m) => `Legacy tunnel logged ${m[1]} connection error(s).` },
  { re: /^O túnel novo registrou (\d+) erro\(s\)\.$/, en: (m) => `New tunnel logged ${m[1]} error(s).` },
];

function translateBatchVerb(pt: string): string {
  const map: Record<string, string> = {
    "falhou porque a GPU do washer não subiu ou o render falhou": "failed because washer GPU did not come up or render failed",
    "falharam porque a GPU do washer não subiu ou o render falhou": "failed because washer GPU did not come up or render failed",
    "falhou no envio do vídeo ao washer (timeout ou conexão)": "failed uploading video to washer (timeout or connection)",
    "falharam no envio do vídeo ao washer (timeout ou conexão)": "failed uploading video to washer (timeout or connection)",
    "foi recusado por vídeo acima de 30 s": "rejected for video over 30 s",
    "foram recusados por vídeo acima de 30 s": "rejected for video over 30 s",
    "falhou no washer": "failed on washer",
    "falharam no washer": "failed on washer",
    "falhou porque o vídeo original sumiu do ERP (404)": "failed because original video missing from ERP (404)",
    "falharam porque o vídeo original sumiu do ERP (404)": "failed because original video missing from ERP (404)",
  };
  return map[pt] ?? pt;
}

export function translateScanText(text: string, locale: MonitorLocale): string {
  if (!text || locale === "pt") return text;
  const trimmed = text.trim();
  const exact = SCAN_EXACT_PT[trimmed];
  if (exact) return exact;
  for (const p of PATTERNS) {
    const m = trimmed.match(p.re);
    if (m) return p.en(m);
  }
  return text;
}

export function translatePayloadError(error: string | undefined, locale: MonitorLocale): string | undefined {
  if (!error || locale === "pt") return error;
  return translateScanText(error, locale);
}