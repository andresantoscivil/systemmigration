# Operação, deploy e rollback

**Plataforma:** Windows Server 2022, sem IIS. Apps em processos manuais/agendados + watchdog Hive.

## Como as coisas sobem hoje (visão descoberta)

### Hive — Content Pipeline + IGsystem

- **Watchdog:** tarefa `HivePipeline-Watchdog` + config [`C:\Hive\watchdog-apps.json`](../sistemas/hive-infra.md) (paths de web, worker, tunnel).
- **Logs:** `C:\Hive\content-pipeline\logs\`, `C:\Hive\igsystem\logs\`, `C:\Hive\hive-tunnels\*.log`.
- **Túneis:** processos `cloudflared` com YAML em `C:\Hive\hive-tunnels\` e `C:\Hive\igsystem\cloudflared\`.

### LeoList Engine

- **Boot:** tarefa `leolist-boot` → `engine_boot.bat` (AdsPower headless, `daily_run.py`, `push_to_server.py`).
- **Fila:** `leolist-queue`, `queue_runner.bat`.
- **Agent v2:** `leolist-v2-agent-keepalive` → `C:\leolist_engine\v2\agent_run.bat` → `agent.log`.
- **Logs:** `C:\leolist_engine\engine.log`, muitos `*.log` na raiz do engine.

### IGsystem (Git)

- Repo: `C:\Hive\igsystem` — branch `main`, remotes GitHub `HiveeChris/IGsystem` e `ig-grabber`.
- Deploy presumido: pull/copy + restart via watchdog (confirmar com o chefe antes de mudar).

## Logs principais

| Sistema | Caminho |
|---------|---------|
| Content Pipeline | `C:\Hive\content-pipeline\logs\` (`api.log`, `shipping.log`, `farm.log`, `portal.log`, `watchdog.log`) |
| IGsystem | `C:\Hive\igsystem\logs\` (`web.log`, `worker.log`, `tunnel.log`) |
| Cloudflare | `C:\Hive\hive-tunnels\*.log` |
| LeoList v2 | `C:\leolist_engine\v2\agent.log` |
| LeoList boot | `C:\leolist_engine\engine.log` |

## Backup observado

| Item | Local |
|------|--------|
| LeoList DB | `C:\leolist_engine\backups\` — snapshots `leolist.db.*.bak` (nov/2026, 5 arquivos na coleta) |
| Content Pipeline | `portal-users.backup-2026-12-16.sqlite3`, pasta `_archive/` |

**Rollback:** restaurar `.bak` / backup SQLite e reiniciar processos afetados — **sempre** combinar com o chefe; testar em cópia antes.

## Cursor worker (André)

Manter `cursor-agent worker start` com API key; ideal apontar `--worker-dir` para o repo Git:

```powershell
cd C:\Hive\igsystem
cursor-agent worker start --name servidor-empresa --api-key ...
```

## Checklist antes de mudança em produção

1. Ler doc do sistema em `docs/sistemas/`.
2. PR no repo Git (`IGsystem` quando aplicável); LeoList pode não ter git no servidor.
3. Janela com chefe; plano de rollback (backup DB + tag/commit).
4. Atualizar `docs/` após deploy.

## O que **não** fazer sem aprovação

- Parar `HivePipeline-Watchdog` ou massa de tarefas `leolist-*`.
- Alterar YAML de túneis Cloudflare ou credenciais JSON referenciadas.
- `git reset --hard` ou sobrescrever `leolist.db` / `igsystem.db` ativos.