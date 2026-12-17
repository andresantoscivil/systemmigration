# Relatório de descoberta — pendente

**Data:** 2026-12-17  
**Motivo:** nenhum self-hosted worker conectado à conta do operador no momento da execução deste agente.

## O que fazer

1. Concluir [setup-worker-servidor.md](../setup-worker-servidor.md).
2. Enviar no chat: **“worker no ar”**.
3. O coordenador irá:
   - confirmar o worker em `list-self-hosted-workers`;
   - solicitar **RequestAccess** (aprovar o cartão);
   - executar inventário read-only e substituir este arquivo por `relatorio-YYYY-MM-DD.md`;
   - preencher `docs/sistemas/*.md`, `conexoes.md` e `operacao.md`.

## Escopo do inventário (checklist)

- [ ] SO, disco, memória, usuários relevantes
- [ ] `systemd`, Docker, PM2/supervisor, portas (`ss -tlnp`)
- [ ] Proxy (nginx/apache/caddy), vhosts, TLS
- [ ] Cron e systemd timers
- [ ] Paths de código, `git remote`, branch, último commit
- [ ] Bancos/filas (metadados, sem dados nem senhas)
- [ ] Integrações externas (sem tokens)
- [ ] `CLAUDE.md` / READMEs existentes na VM
- [ ] Backups, logs, monitoramento

Script auxiliar (rodar no servidor): [checklist-readonly.sh](checklist-readonly.sh)