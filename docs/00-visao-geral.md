# Visão geral da arquitetura do servidor

> **Status da documentação:** estrutura criada; inventário em produção **pendente** até o [worker self-hosted](setup-worker-servidor.md) estar conectado e aprovado. Após a descoberta, esta página será preenchida com fatos do servidor.

## Propósito deste repositório

Centralizar, em **português**, o entendimento de:

- quais sistemas rodam no servidor do chefe;
- como se conectam entre si e com serviços externos;
- como operar (deploy, logs, backup, rollback);
- riscos e decisões em aberto.

O **código** das aplicações continua nos repositórios de cada app; aqui ficam mapas, runbooks e regras para agentes (`AGENTS.md` / `CLAUDE.md`).

## Diagrama planejado (será atualizado após descoberta)

```mermaid
flowchart TB
  internet[Internet]
  edge[Proxy reverso nginx/apache/caddy]
  apps[Aplicacoes no servidor]
  data[Bancos filas cache]
  ext[APIs externas email storage]

  internet --> edge
  edge --> apps
  apps --> data
  apps --> ext
```

## Lista de sistemas

| Sistema | Função | Doc | Status |
|---------|--------|-----|--------|
| _A preencher_ | — | `docs/sistemas/` | Aguardando inventário |

## Como atualizar esta documentação

1. Worker no servidor executa inventário read-only (ver `docs/discovery/checklist-readonly.sh`).
2. Coordenador na nuvem consolida em `docs/sistemas/<nome>.md` e `docs/conexoes.md`.
3. Qualquer mudança em produção exige atualização dos MDs afetados (ver `AGENTS.md`).

## Links rápidos

- [Setup do worker](setup-worker-servidor.md)
- [Conexões entre componentes](conexoes.md)
- [Operação e deploy](operacao.md)
- [Riscos e decisões](riscos-e-decisoes.md)
- [Glossário](glossario.md)