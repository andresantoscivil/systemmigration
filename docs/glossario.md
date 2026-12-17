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

_Adicionar siglas internas da empresa e nomes de produtos após a descoberta._