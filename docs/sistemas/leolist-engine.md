# LeoList Engine

Automação **LeoList**: scraping agendado, filas, agent v2, integração **AdsPower**.

## Resumo

Grande conjunto de scripts Python e **~59 tarefas agendadas** `leolist-*`; banco principal SQLite; **sem repositório Git** na raiz do engine na descoberta.

## Onde roda

| Item | Valor |
|------|--------|
| Path | `C:\leolist_engine` |
| DB principal | `C:\leolist_engine\leolist.db` (~2465 MB; ativo na coleta) |
| Backups | `C:\leolist_engine\backups\` — `leolist.db.*.bak` |
| Agent v2 | `C:\leolist_engine\v2\` — `agent_run.bat`, `agent.log` |

## Tarefas críticas (amostra)

| Tarefa | Estado (coleta) | Ação |
|--------|-----------------|------|
| `leolist-hourly-scrape` | Running | `hourly_scrape.bat` |
| `leolist-v2-agent-keepalive` | Running | `v2\agent_run.bat` |
| `leolist-boot` | Ready | `engine_boot.bat` — AdsPower + `daily_run.py` |
| `leolist-queue` | Ready | `queue_runner.bat` |

## AdsPower

`engine_boot.bat` referencia API local **AdsPower** (`127.0.0.1:50325`); processo **AdsPower Global** em várias portas.

## Logs

`engine.log`, `v2\agent.log`, muitos `*.log` na raiz de `leolist_engine`.

## Riscos

- Alterar uma tarefa `leolist-*` sem mapa completo pode quebrar fila/boot.
- Deploy por cópia — documentar origem do código com o chefe antes de mudanças grandes.