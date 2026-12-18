import type { MonitorLocale } from "../locale-types";

export interface UiStrings {
  appTitle: string;
  appSubtitle: string;
  openProblems: string;
  lastScan: string;
  filterProblems: string;
  refresh: string;
  downloadWidget: string;
  failure: string;
  failures: string;
  attention: string;
  attentions: string;
  langToEn: string;
  langToPt: string;
  publicBanner: string;
  staleScan: (min: number) => string;
  seedBannerInitial: string;
  seedBannerWait: string;
  seedBannerError: (err: string) => string;
  sidebarCollapse: string;
  sidebarExpand: string;
  problemsRail: string;
  scanAllOk: string;
  scans24h: string;
  noOpenProblems: string;
  loadingMap: string;
  close: string;
  drawerMinimize: string;
  drawerExpand: string;
  verified: (rel: string) => string;
  notVerifiedYet: string;
  last24h: string;
  occurrences: string;
  openCount: (n: number) => string;
  nothingOdd: string;
  resolved: string;
  failureLabel: string;
  attentionLabel: string;
  occurrencesCount: (n: string) => string;
  lastRelative: (rel: string) => string;
  resolvedAt: (when: string) => string;
  since: (when: string) => string;
  until: (when: string) => string;
  helpSr: string;
  helpProcess: string;
  helpCredential: string;
  askAdvisor: string;
  advisorTitle: string;
  advisorPreparing: string;
  advisorPlaceholder: string;
  advisorSend: string;
  advisorCloseChat: string;
  advisorTeamGate: string;
  advisorNetworkError: string;
  advisorGenericError: string;
  adminLoginTitle: string;
  adminLoginHint: string;
  adminPasswordPlaceholder: string;
  adminLoginSubmit: string;
  adminLoginWrong: string;
  adminLoginNotReady: string;
  adminLoginRateLimited: string;
  adminLogout: string;
  notificationsSection: string;
  notificationsNightTitle: string;
  notificationsRecent: string;
}

const PT: UiStrings = {
  appTitle: "Hive · Mapa vivo",
  appSubtitle: "IGsystem e Content Pipeline",
  openProblems: "Problemas abertos",
  lastScan: "Última varredura",
  filterProblems: "Só problemas",
  refresh: "Atualizar",
  downloadWidget: "Baixar janelinha",
  failure: "falha",
  failures: "falhas",
  attention: "atenção",
  attentions: "atenções",
  langToEn: "English",
  langToPt: "Português",
  publicBanner:
    "Visão pública: apenas as cores do mapa. Use a senha de visitante abaixo, sua conta do time no Grok Build, ou a janelinha no Windows para ver os detalhes.",
  staleScan: (min: number) => `Sem varredura há ${min} min: o ciclo automático pode ter parado.`,
  seedBannerInitial: "Mostrando o levantamento inicial de 17/12",
  seedBannerWait: "Mostrando o levantamento inicial de 17/12; as varreduras automáticas aparecem aqui assim que começarem.",
  seedBannerError: (err: string) => `Mostrando o levantamento inicial de 17/12 (${err}).`,
  sidebarCollapse: "Recolher painel esquerdo",
  sidebarExpand: "Abrir painel esquerdo",
  problemsRail: "Problemas",
  scanAllOk: "Tudo normal na última varredura.",
  scans24h: "Varreduras (24 h)",
  noOpenProblems: "Nenhum problema aberto. Tudo rodando.",
  loadingMap: "Carregando o mapa…",
  close: "Fechar",
  drawerMinimize: "Recolher painel",
  drawerExpand: "Expandir detalhes",
  verified: (rel: string) => `verificado ${rel}`,
  notVerifiedYet: "Ainda não verificado.",
  last24h: "Últimas 24 h",
  occurrences: "Ocorrências",
  openCount: (n: number) => `(${n} abertas)`,
  nothingOdd: "Nada de estranho registrado aqui.",
  resolved: "Resolvido",
  failureLabel: "Falha",
  attentionLabel: "Atenção",
  occurrencesCount: (n: string) => `${n} ocorrências · `,
  lastRelative: (rel: string) => `última ${rel}`,
  resolvedAt: (when: string) => `resolvido ${when}`,
  since: (when: string) => `desde ${when}`,
  until: (when: string) => `até ${when}`,
  helpSr: "Ajuda sobre este componente",
  helpProcess: "Processo:",
  helpCredential: "Key/file:",
  askAdvisor: "Perguntar sobre este erro",
  advisorTitle: "Assessor Hive",
  advisorPreparing: "Preparando resposta…",
  advisorPlaceholder: "Sua pergunta…",
  advisorSend: "Enviar",
  advisorCloseChat: "Fechar chat",
  advisorTeamGate:
    "Entre com sua conta da equipe no Grok Build para perguntar ao assessor sobre este alerta.",
  advisorNetworkError: "Erro de rede ao contactar o assessor.",
  advisorGenericError: "Não foi possível falar com o assessor.",
  adminLoginTitle: "Acesso completo (visitante)",
  adminLoginHint: "Senha fornecida pela equipe. Abre detalhes dos erros e o chat do assessor neste navegador.",
  adminPasswordPlaceholder: "Senha",
  adminLoginSubmit: "Entrar",
  adminLoginWrong: "Senha incorreta.",
  adminLoginNotReady: "A senha de visitante ainda não está configurada no servidor.",
  adminLoginRateLimited: "Muitas tentativas. Espere alguns minutos.",
  adminLogout: "Sair (visitante)",
  notificationsSection: "Notificações",
  notificationsNightTitle: "Como foi a noite",
  notificationsRecent: "Varreduras recentes",
};

const EN: UiStrings = {
  appTitle: "Hive · Live map",
  appSubtitle: "IGsystem and Content Pipeline",
  openProblems: "Open issues",
  lastScan: "Last scan",
  filterProblems: "Issues only",
  refresh: "Refresh",
  downloadWidget: "Download desktop strip",
  failure: "failure",
  failures: "failures",
  attention: "warning",
  attentions: "warnings",
  langToEn: "English",
  langToPt: "Português",
  publicBanner:
    "Public view: map colors only. Use the guest password below, sign in with your team on Grok Build, or the Windows strip for full detail.",
  staleScan: (min: number) => `No scan for ${min} min—the automatic cycle may have stopped.`,
  seedBannerInitial: "Showing the initial survey from Dec 17",
  seedBannerWait: "Showing the initial survey from Dec 17; automatic scans will appear here once they start.",
  seedBannerError: (err: string) => `Showing the initial survey from Dec 17 (${err}).`,
  sidebarCollapse: "Collapse left panel",
  sidebarExpand: "Open left panel",
  problemsRail: "Issues",
  scanAllOk: "All clear on the last scan.",
  scans24h: "Scans (24 h)",
  noOpenProblems: "No open issues. Everything is running.",
  loadingMap: "Loading map…",
  close: "Close",
  drawerMinimize: "Collapse panel",
  drawerExpand: "Expand details",
  verified: (rel: string) => `checked ${rel}`,
  notVerifiedYet: "Not checked yet.",
  last24h: "Last 24 h",
  occurrences: "Incidents",
  openCount: (n: number) => `(${n} open)`,
  nothingOdd: "Nothing unusual recorded here.",
  resolved: "Resolved",
  failureLabel: "Failure",
  attentionLabel: "Warning",
  occurrencesCount: (n: string) => `${n} incidents · `,
  lastRelative: (rel: string) => `last ${rel}`,
  resolvedAt: (when: string) => `resolved ${when}`,
  since: (when: string) => `since ${when}`,
  until: (when: string) => `through ${when}`,
  helpSr: "Help for this component",
  helpProcess: "Process:",
  helpCredential: "Key/file:",
  askAdvisor: "Ask about this error",
  advisorTitle: "Hive advisor",
  advisorPreparing: "Preparing reply…",
  advisorPlaceholder: "Your question…",
  advisorSend: "Send",
  advisorCloseChat: "Close chat",
  advisorTeamGate: "Sign in with your team on Grok Build to ask the advisor about this alert.",
  advisorNetworkError: "Network error contacting the advisor.",
  advisorGenericError: "Could not reach the advisor.",
  adminLoginTitle: "Full access (guest)",
  adminLoginHint: "Password from the team. Unlocks error detail and the advisor chat in this browser.",
  adminPasswordPlaceholder: "Password",
  adminLoginSubmit: "Enter",
  adminLoginWrong: "Wrong password.",
  adminLoginNotReady: "Guest password is not configured on the server yet.",
  adminLoginRateLimited: "Too many attempts. Wait a few minutes.",
  adminLogout: "Sign out (guest)",
  notificationsSection: "Notifications",
  notificationsNightTitle: "How was the night",
  notificationsRecent: "Recent scans",
};

export function uiStrings(locale: MonitorLocale): UiStrings {
  return locale === "en" ? EN : PT;
}