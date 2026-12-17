# Mapa de conexões

**Servidor:** `WIN-JIFU2HT5O5J` — atualizado 2026-12-17.

## Entrada externa

| Origem | Destino | Porta / protocolo | Notas |
|--------|---------|-------------------|--------|
| Internet | Host | **22/tcp** OpenSSH | `sshd` em `0.0.0.0` / `::` |
| Internet | Host | **3389/tcp** RDP | Exposto |
| Internet | Cloudflare | Túneis `cloudflared` | 3 processos; métricas em `127.0.0.1:20301,20303,20304` |
| Internet | `instagram.hivemarketingspace.com` | → `127.0.0.1:3200` | IGsystem |
| Internet | `pipeline.hivemarketingspace.com` | → `127.0.0.1:8871` | Portal (content-pipeline) |

Apps Python adicionais **só loopback** (não expostos diretamente pelo túnel listado):

| Porta | Serviço |
|-------|---------|
| 8865 | `pipeline.py` (API) |
| 8867 | `farm_bridge.py` |
| 8873 | shipping service |

## AdsPower

| Componente | Porta | Uso |
|------------|-------|-----|
| AdsPower Global API | `50325` (e portas dinâmicas 20408+) | `engine_boot.bat`, automação LeoList |

## Bancos (arquivo SQLite — sem porta de rede)

| Arquivo | Sistema |
|---------|---------|
| `C:\Hive\igsystem\data\igsystem.db` | IGsystem |
| `C:\Hive\content-pipeline\pipeline.db` (+ `shipping-packs.sqlite3`, `farm-bridge.db`, etc.) | Content Pipeline |
| `C:\leolist_engine\leolist.db` | LeoList Engine (~2,4 GB na coleta) |

## Integrações externas (nomes de env — sem valores)

Documentadas por sistema; exemplos em IGsystem `.env`: `RAPIDAPI_*`, `MLS_*`, `CB_*`, `GOOGLE_SERVICE_ACCOUNT_*`, `TIKHUB_*`, `ALIAS_API_KEY`, `DASHBOARD_PASSWORD`.

SNF Factory: `ANYMSG_TOKEN` em `.env`.

## Cron / agendamento

| Tarefa | Efeito |
|--------|--------|
| `HivePipeline-Watchdog` | `pythonw watchdog.py` em `C:\Hive\content-pipeline` |
| `leolist-hourly-scrape` | `hourly_scrape.bat` |
| `leolist-v2-agent-keepalive` | `v2\agent_run.bat` |
| `leolist-boot` | AdsPower headless + `daily_run.py` + `push_to_server.py` |
| `leolist-queue` | dispara boot em horários |
| ~55 outras `leolist-*` | modelos/operações (audit, bump, scrape, push, …) |

## Diagrama

```mermaid
flowchart LR
  subgraph public [Publico]
    users[Usuarios]
    cf[Cloudflare]
  end
  subgraph host [WIN-JIFU2HT5O5J loopback]
    ig[IGsystem :3200]
    portal[Portal :8871]
    api[Pipeline API :8865]
    farm[Farm :8867]
    ship[Shipping :8873]
  end
  subgraph data [SQLite]
    db1[(igsystem.db)]
    db2[(pipeline.db)]
    db3[(leolist.db)]
  end
  users --> cf
  cf --> ig
  cf --> portal
  ig --> db1
  api --> db2
  portal --> db2
  leo[LeoList tasks] --> db3
```