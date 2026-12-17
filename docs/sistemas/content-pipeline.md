# Content Pipeline (Hive)

Suite **Python** para pipeline de conteúdo: API, portal web, farm bridge, shipping.

## Resumo

Vários processos Python em loopback, um portal exposto via Cloudflare; watchdog dedicado.

## Onde roda

| Item | Valor |
|------|--------|
| Path | `C:\Hive\content-pipeline` |
| README | `README.md` no path |
| API | `127.0.0.1:8865` — `pipeline.py` |
| Farm bridge | `127.0.0.1:8867` — `farm_bridge.py` |
| Portal | `127.0.0.1:8871` — `portal.py` |
| Shipping | `127.0.0.1:8873` |
| URL pública | `pipeline.hivemarketingspace.com` → portal (`C:\Hive\hive-tunnels\hive-pipeline.yml`) |

## Dados

- `pipeline.db`, `shipping-packs.sqlite3`, `farm-bridge.db`, etc.
- `.env.local` — ex.: `SESSION_COOKIE_SECURE` (nome apenas na doc).

## Orquestração

- Tarefa **`HivePipeline-Watchdog`** (Running): `pythonw watchdog.py`.
- Runtime Python embarcado possível: `runtime\python\python.exe`.

## Logs

`C:\Hive\content-pipeline\logs\` — `api.log`, `shipping.log`, `farm.log`, `portal.log`, `watchdog.log`.

## Backup

`portal-users.backup-2026-12-16.sqlite3`; pasta `_archive/`.