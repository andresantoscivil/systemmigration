# IGsystem

Dashboard e automação **Instagram** (stack Hive).

## Resumo

Aplicação **Next.js** com worker e túnel Cloudflare; integrações com APIs externas (RapidAPI, MLS, CB, Google service account, TikHub, Alias ERP).

## Onde roda

| Item | Valor |
|------|--------|
| Path | `C:\Hive\igsystem` |
| Git | `origin` → `https://github.com/HiveeChris/IGsystem.git`; remote `ig-grabber` |
| Branch | `main` (último commit visto: `092074a` — nov/2026) |
| Web | `127.0.0.1:3200` (`node`) |
| URL pública | `instagram.hivemarketingspace.com` → túnel em `cloudflared\config.yml` |

## Dados

- SQLite: `C:\Hive\igsystem\data\igsystem.db` (~656 MB na coleta).
- Config: `.env` / `.env.example` — ver nomes de variáveis em [`conexoes.md`](../conexoes.md).

## Orquestração

Entrada em `C:\Hive\watchdog-apps.json` — web, worker in-process, tunnel (logs em `logs\`).

## Logs

`C:\Hive\igsystem\logs\` — `web.log`, `worker.log`, `tunnel.log`.

## Riscos

- Segredos em `.env` no disco; proteger NTFS e backup.
- Único repo Git bem identificado no servidor — bom candidato a PRs via GitHub.