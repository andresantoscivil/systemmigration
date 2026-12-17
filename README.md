# systemmigration

Repositório de **documentação de arquitetura e migração** dos sistemas que rodam no servidor da empresa. Código das aplicações permanece nos repos de cada app; aqui ficam mapas, runbooks e regras para humanos e agentes.

## Começar aqui

1. **[Conectar o servidor (worker self-hosted)](docs/setup-worker-servidor.md)** — passo obrigatório antes do inventário.
2. **[Visão geral](docs/00-visao-geral.md)** — lista de sistemas e diagrama (atualizado após descoberta).
3. **[Regras para agentes](AGENTS.md)** — mesmas regras em [CLAUDE.md](CLAUDE.md) para o Claude na VM do chefe.

## Índice da documentação

| Documento | Conteúdo |
|-----------|----------|
| [docs/00-visao-geral.md](docs/00-visao-geral.md) | Propósito, diagrama, lista de sistemas |
| [docs/conexoes.md](docs/conexoes.md) | Portas, APIs, bancos, cron |
| [docs/operacao.md](docs/operacao.md) | Deploy, logs, backup, rollback |
| [docs/riscos-e-decisoes.md](docs/riscos-e-decisoes.md) | Riscos, perguntas ao chefe, decisões |
| [docs/glossario.md](docs/glossario.md) | Termos |
| [docs/sistemas/](docs/sistemas/) | Um arquivo por sistema (+ [template](docs/sistemas/_TEMPLATE.md)) |
| [docs/discovery/checklist-readonly.sh](docs/discovery/checklist-readonly.sh) | Script de inventário read-only (rodar no servidor) |
| [docs/setup-worker-servidor.md](docs/setup-worker-servidor.md) | Instalar CLI e `agent worker start` |
| [docs/monitor.md](docs/monitor.md) | Mapa vivo: varredura a cada 30 min e app dos balões |

## Fluxo de trabalho

```mermaid
flowchart LR
  voce[Operador PT] --> cloud[Cloud Agent]
  cloud --> worker[Worker no servidor]
  worker --> cloud
  cloud --> git[PR neste repo]
  claude[Claude conta chefe] --> git
```

- Pedidos em **português**; código e PRs em **inglês**.
- Produção: **read-only** para agentes até aprovação explícita.

## Estado atual

Inventário read-only de **2026-12-17** no servidor Windows `WIN-JIFU2HT5O5J` (worker `servidor-empresa`). Comece por [docs/00-visao-geral.md](docs/00-visao-geral.md).