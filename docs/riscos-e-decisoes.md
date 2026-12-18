# Riscos, dívida técnica e decisões

Atualizado após descoberta **2026-12-17**.

## Riscos de segurança e operação

| Risco | Severidade | Detalhe |
|-------|------------|---------|
| **SSH e RDP expostos** na Internet | Alta | Portas 22 e 3389 em `0.0.0.0`/`::` — reforçar firewall, VPN, chaves, limitar IP |
| Execução como **Administrator** | Alta | SNF Factory e worker Cursor iniciaram em `C:\Users\Administrator`; ampliar superfície |
| **Uptime ~160 dias** | Média | Patches pendentes; janela de reboot planejada |
| **SQLite grande em produção** | Média | `leolist.db` ~2,4 GB; `igsystem.db` ~656 MB — backup e corrupção |
| **LeoList sem Git** em `C:\leolist_engine` | Média | Drift entre servidores; difícil auditar mudanças |
| **Túnel legado** | Baixa | `hive-legacy.yml` — comentários indicam migração; evitar config duplicada |
| **hivecrawl Docker** no disco | Baixa | Compose presente; serviço não escuta — não confundir com runtime atual |
| **Muitas tarefas agendadas** (~59 `leolist-*`) | Média | Interdependências opacas; testar antes de desabilitar uma tarefa |
| **AdsPower + automação** | Média | Dependência de browser farm; API local 50325 |

## Decisões registradas

| Data | Decisão | Notas |
|------|---------|-------|
| 2026-12-17 | Docs centralizados em `systemmigration` | PT docs, EN code/PRs — `AGENTS.md` / `CLAUDE.md` |
| 2026-12-17 | Produção read-only para agentes até aprovação explícita | Inventário via worker `servidor-empresa` |

## Perguntas abertas para o chefe

1. Qual é o **processo oficial de deploy** do LeoList Engine (sem `.git`)?
2. SSH/RDP: há **VPN** ou allowlist de IP que não apareceu na coleta?
3. Content Pipeline e IGsystem: quem **reinicia** após deploy? Só watchdog?
4. Existe **segundo servidor** ou tudo é single-node?
5. Política de **rotação** de chaves (`RAPIDAPI`, `ALIAS`, Cloudflare tunnel JSON)?
6. SNF Factory: escopo de negócio e se pode sair de `Administrator`?

## Dívida técnica sugerida

- Versionar LeoList ou espelhar em repo privado.
- Usuário Windows dedicado (não Administrator) para workers e apps.
- Consolidar túneis Cloudflare (retirar legacy quando seguro).
- Adicionar `CLAUDE.md` no servidor apontando para este repo (symlink ou cópia).