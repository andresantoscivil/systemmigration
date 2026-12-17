export interface NodeHelp {
  what: string;
  process?: string;
  credential?: string;
  extra?: string;
}

import type { MonitorLocale } from "./locale-types";
import { uiStrings } from "./i18n/ui-strings";

export function formatHelpCard(help: NodeHelp, locale: MonitorLocale = "pt"): string {
  const ui = uiStrings(locale);
  const lines = [help.what];
  if (help.process) lines.push(`${locale === "en" ? ui.helpProcess : "Processo:"} ${help.process}`);
  if (help.credential) lines.push(`${locale === "en" ? ui.helpCredential : "Chave/arquivo:"} ${help.credential}`);
  if (help.extra) lines.push(help.extra);
  return lines.join("\n\n");
}