# Glossário

Termos usados neste projeto de documentação e na operação do servidor.

| Termo | Significado |
|-------|-------------|
| **Worker self-hosted** | Processo `agent worker start` no servidor, ligado à conta Cursor do operador, para tarefas remotas read-only. |
| **Coordenador (cloud agent)** | Agente na nuvem que consolida relatórios, escreve `docs/` e abre PRs. |
| **Descoberta** | Inventário read-only: serviços, portas, proxies, cron, repos git, bancos (metadados). |
| **systemmigration** | Repositório de documentação de arquitetura e migração de sistemas (não necessariamente o código das apps). |
| **Produção** | Servidor onde o chefe roda ferramentas críticas da empresa. |
| **PR** | Pull request — revisão antes de merge. |
| **Rollback** | Reverter deploy para versão anterior estável. |

| **Hive** | Conjunto de apps em `C:\Hive\` (IGsystem, content-pipeline, túneis). |
| **LeoList Engine** | Automação em `C:\leolist_engine` com tarefas `leolist-*`. |
| **cloudflared** | Agente Cloudflare Tunnel — expõe apps loopback na Internet. |
| **AdsPower** | Ferramenta de perfis/browsers automatizados; API local ~50325. |
| **Watchdog** | `HivePipeline-Watchdog` + `watchdog-apps.json` — mantém processos Hive. |