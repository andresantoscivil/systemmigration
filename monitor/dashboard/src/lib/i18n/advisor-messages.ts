import type { MonitorLocale } from "../locale-types";

export interface AdvisorMsg {
  notConfigured: string;
  urlMissing: string;
  notReachable: string;
  tokenRejected: string;
  busy: string;
  badUrl: string;
  generic: string;
  network: string;
  timeout: string;
  rateLimit: string;
  badBody: string;
  messageTooLong: string;
  messageEmpty: string;
  teamRequired: string;
  sessionTitle: string;
  sessionTitleEn: string;
}

const PT: AdvisorMsg = {
  notConfigured: "O assessor ainda não foi configurado (MONITOR_ADVISOR_AGENT_URL).",
  urlMissing: "MONITOR_ADVISOR_AGENT_URL ausente.",
  notReachable: "O assessor não está acessível nessa URL. Em App Secrets, use a base do agente (termina no ID), sem /v1/session.",
  tokenRejected: "Token do assessor recusado. Confira MONITOR_ADVISOR_BEARER nas App Secrets.",
  busy: "O assessor ainda está ocupado. Espere alguns segundos e tente de novo.",
  badUrl: "URL do assessor incorreta. Ajuste MONITOR_ADVISOR_AGENT_URL (base do deploy, sem path extra).",
  generic: "Não foi possível falar com o assessor agora. Tente de novo em instantes.",
  network: "Assessor inacessível na rede.",
  timeout: "O assessor demorou demais para responder. Tente de novo.",
  rateLimit: "Muitas perguntas seguidas. Espere um minuto.",
  badBody: "Corpo inválido.",
  messageTooLong: "Mensagem longa demais.",
  messageEmpty: "Mensagem vazia.",
  teamRequired: "Acesso completo necessário (time ou senha de visitante).",
  sessionTitle: "Hive mapa — incidente",
  sessionTitleEn: "Hive map — incident",
};

const EN: AdvisorMsg = {
  notConfigured: "Advisor not configured yet (MONITOR_ADVISOR_AGENT_URL).",
  urlMissing: "MONITOR_ADVISOR_AGENT_URL missing.",
  notReachable: "Advisor not reachable at this URL. In App Secrets, use the agent base URL (ends with ID), without /v1/session.",
  tokenRejected: "Advisor token rejected. Check MONITOR_ADVISOR_BEARER in App Secrets.",
  busy: "Advisor is busy. Wait a few seconds and try again.",
  badUrl: "Incorrect advisor URL. Fix MONITOR_ADVISOR_AGENT_URL (deploy base, no extra path).",
  generic: "Could not reach the advisor right now. Try again shortly.",
  network: "Advisor unreachable on the network.",
  timeout: "Advisor took too long to respond. Try again.",
  rateLimit: "Too many questions in a row. Wait a minute.",
  badBody: "Invalid body.",
  messageTooLong: "Message too long.",
  messageEmpty: "Empty message.",
  teamRequired: "Full access required (team sign-in or guest password).",
  sessionTitle: "Hive mapa — incidente",
  sessionTitleEn: "Hive map — incident",
};

export function advisorMessages(locale: MonitorLocale): AdvisorMsg {
  return locale === "en" ? EN : PT;
}