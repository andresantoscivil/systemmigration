export interface NodeHelp {
  what: string;
  process?: string;
  credential?: string;
  extra?: string;
}

export function formatHelpCard(help: NodeHelp): string {
  const lines = [help.what];
  if (help.process) lines.push(`Processo: ${help.process}`);
  if (help.credential) lines.push(`Chave/arquivo: ${help.credential}`);
  if (help.extra) lines.push(help.extra);
  return lines.join("\n\n");
}