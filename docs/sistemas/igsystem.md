# IGsystem

Dashboard e automação **Instagram** (stack Hive): acompanha as contas de Instagram de cada modelo e mede o funil views → lander → cliques OnlyFans → assinantes/receita.

> **Apresentação interativa (Canvas):** [IGsystem — apresentação da arquitetura](https://cursor.com/canvas/store-c0b8481b-37f7-4464-b6a8-613ffacf4dbf/60dac411-b32f-41d2-91a8-6d4b305e04f3)
> **Mapa vivo:** os mesmos balões, atualizados a cada 30 min com o que está acontecendo. Ver [docs/monitor.md](../monitor.md).
> Diagramas, fluxos, gráficos de falha e mapa de onde mexer. Este arquivo é o resumo em texto.

## Estado em 2026-12-17 (BRT)

| Item | Situação |
|------|----------|
| Site | No ar (`/login`, túnel `/ready` e URL pública com HTTP 200) |
| Coleta diária | **Parada**: run #197 (17/12 08:00) falhou com `invalid_grant` na conta de serviço Google |
| Run anterior | #196 (16/12): 777 de 840 contas falharam com TikHub HTTP 400 "Please retry" |
| Backup | Último manual em 19/11; sem tarefa agendada; mesmo disco |
| Git | 3 commits (`HiveeChris`, direto na `main`); build `.next` de 19/11 |

## Onde roda

| Item | Valor |
|------|--------|
| Path | `C:\Hive\igsystem` |
| Git | `origin` → `https://github.com/HiveeChris/IGsystem.git`; remote `ig-grabber` (app original) |
| Web | `127.0.0.1:3200` (`node next start`) |
| Worker | processo separado: `node tsx/cli.mjs --env-file=.env src/worker/index.ts` |
| URL pública | `instagram.hivemarketingspace.com` → túnel `hive-instagram` (`cloudflared\config.yml`) |
| Orquestração | `HivePipeline-Watchdog` + `C:\Hive\watchdog-apps.json` (**não** PM2; não usar `start.bat`) |

## Stack

- Next.js 16.3 (App Router, Server Components + 18 Server Actions), React 19.2, Node 22.
- SQLite via better-sqlite3 + Drizzle (16 migrações). Web e worker separados porque o driver é síncrono.
- 83 arquivos em `src`, ~17,9 mil linhas; 0 testes; sem ESLint/CI (só `typecheck`).

## Ferramentas (telas)

Overview, Models, Model detalhe, Model setup (planilha, colunas, URLs OF), Reels, Rules (limites das flags), Collection (profundidade e custo), Runs (histórico e agenda), Login (senha única `DASHBOARD_PASSWORD`, cookie de 30 dias).

## Fluxos

1. **Coleta diária IG** — 08:00 BRT: lê planilha → coleta reels/perfil via TikHub (32 em paralelo, 290 chamadas/min) → `reconcileViews` → flags → escreve a coluna de flag na planilha.
2. **Funil de cliques** — mylocalsocials (MLS) por lander e dia; slots free/paid/cupid; checagem de lander.
3. **Subs/receita** — Alias ERP (CreatorBooster como reserva).
4. **Regras → planilha** — salvar `/rules` recalcula e reescreve as cores.
5. **Onboarding de modelo** — criar → vincular planilha (SA como Editor) → mapear colunas → URLs OF → rodar.

Flags: vermelho (banida), laranja (sem post 24h), amarelo (fraca), verde (vencedora, ≥ 20 mil views/7d), branco.

## Dados

`data\igsystem.db` (~655 MiB, 16 tabelas). Maiores: `reel_snapshots` 2,3 mi, `reels` 494 mil, `account_daily_stats` 181 mil, `run_items` 179 mil, `accounts` 11.238 (2.674 ativas).

## Integrações (nomes de variáveis)

| Serviço | Variáveis |
|---------|-----------|
| TikHub (atual) | `TIKHUB_KEY`, `TIKHUB_BASE_URL` |
| mylocalsocials | `MLS_API_KEY`, `MLS_BASE_URL` |
| Alias ERP | `ALIAS_API_KEY`, `ALIAS_BASE_URL` |
| Google Sheets | `GOOGLE_SERVICE_ACCOUNT_FILE` (`secrets\google-service-account.json`) — **inválida hoje** |
| Legado | `RAPIDAPI_KEY`, `RAPIDAPI_HOST`, `CB_API_KEY`, `CB_BASE_URL` |
| App | `DATABASE_FILE`, `DEFAULT_TIMEZONE`, `IN_PROCESS_WORKER`, `DASHBOARD_PASSWORD`, `IG_RATE_PER_MINUTE`, `MLS_RATE_PER_MINUTE`, `IG_CONCURRENCY` |

## O que quebra (e como foi resolvido)

Runs: 67 sucesso, 115 parciais, 12 falhas, 3 canceladas. Itens com falha: 22.556 de 178.883 (12,6%).

| Categoria | Status | Resumo |
|-----------|--------|--------|
| Troca do provedor IG (RapidAPI → TikHub) | Resolvido | ~20 mil erros em ago–set; cliente reescrito em ~21/09 |
| Bans falsos | Resolvido | Transitório testado primeiro, só perfil prova ban, 1 strike/dia, second look, `repair:bans` |
| Rate limit / vazão | Resolvido | AIMD com Retry-After, disjuntor por chamada |
| Auth/saldo do provedor | Resolvido | 401/402/403 tratados como transitório + disjuntor |
| Ciclo de vida da run | Resolvido | Heartbeat corrigido, reaper por heartbeat, retomada por `run_items` |
| Integridade de views/flags | Resolvido | `reconcileViews` como dono único; `repair:views` |
| Infra Windows | Resolvido | fork em vez de cluster, `Unblock-File`, `--use-system-ca`, tsx direto, `utf-8-sig` |
| Planilha/schema | Resolvido | Retry na próxima run; `db:migrate`; trava de cabeçalho |
| Lander/MLS | Parcial | Domínios ao vivo; 2.395 contas com link `missing` |
| **TikHub 400 "Please retry"** | **Aberto** | Fora de `TRANSIENT_PATTERNS`; tratar como transitório |
| **Google SA `invalid_grant`** | **Aberto** | Nova conta/chave e recompartilhar as 22 abas |

## Operação

- Subir: watchdog cuida (boot). Manual: `Start-ScheduledTask HivePipeline-Watchdog`.
- Parar: parar o watchdog primeiro, senão ele relança em 30 s.
- Web exige `npm run build` após mudança; worker roda TS direto (só reiniciar).
- Worker morto no meio: após 5 min sem heartbeat a run vira `failed` "Interrupted"; reenfileirar (itens concluídos são pulados).
- Logs: `logs\web.log`, `logs\worker.log`, `logs\tunnel.log` (sem rotação; web/worker sem timestamp).

## Onde mexer

- **Seguro:** nova rota `src/app/api/<nome>/route.ts`; nova tela + `side-nav.tsx` + `queries.ts`; nova action em `actions.ts`; nova integração `src/lib/<serviço>/client.ts` com limiter; schema → `db:generate` → `db:migrate`.
- **Frágil:** `pipeline/run.ts` (1.061 linhas), `collect.ts` + `instagram/client.ts` (classificação de erro decide ban), `sheets/*` (escrevem nas planilhas dos clientes), `flags/engine.ts`.

## Ideias priorizadas

1. **Urgente:** nova chave Google SA + tratar TikHub 400 "Please retry" como transitório.
2. Alertas de run failed/partial.
3. Backup diário com retenção fora do disco.
4. Watchdog com health check HTTP.
5. Rotação de log com timestamp.
6. Testes (flags, classificação de erro, plano de coleta) + ESLint + CI.
7. Atualizar README e `.env.example`.
8. Servidor standalone, cloudflared atualizado.
9. Retenção de `reel_snapshots` + VACUUM.
10. Painel de saúde dos provedores em `/runs`.
