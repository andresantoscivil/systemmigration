# Visão geral da arquitetura do servidor

**Host:** Windows Server 2022 (`WIN-JIFU2HT5O5J`) — worker Cursor `servidor-empresa`  
**Última descoberta:** 2026-12-17 ([relatório](discovery/relatorio-2026-12-17.md))

## Propósito do servidor

Máquina Windows de **alta capacidade** (~383 GB RAM, ~1,8 TB em `C:`) que concentra:

1. **Hive** — marketing/automação (Instagram dashboard, content pipeline, túneis Cloudflare).
2. **LeoList Engine** — automação/scraping LeoList com dezenas de tarefas agendadas, SQLite principal e integração **AdsPower**.
3. **SNF Factory** — projeto em `C:\Users\Administrator\snf_factory`.
4. **Ferramentas de agente** — serviço **Claude** (`CoworkVMService`) e Cursor worker.

Não há **IIS** nem **Docker ativo** no host; apps web escutam em **127.0.0.1** e são publicadas via **cloudflared**. Bancos são **SQLite em arquivo**, não há SQL Server/MySQL/PostgreSQL em escuta.

## Diagrama de alto nível

```mermaid
flowchart TB
  internet[Internet]
  cf[Cloudflare Tunnel cloudflared]
  ig[IGsystem Next.js :3200]
  cp[Content Pipeline Python :8865-8873]
  sqlite[(SQLite files)]
  leo[LeoList Engine schedules + Python]
  ads[AdsPower Global]
  ssh[OpenSSH :22]
  rdp[RDP :3389]

  internet --> cf
  cf --> ig
  cf --> cp
  ig --> sqlite
  cp --> sqlite
  leo --> sqlite
  leo --> ads
  internet --> ssh
  internet --> rdp
```

## Lista de sistemas

| Sistema | Função | Documentação |
|---------|--------|----------------|
| IGsystem | Dashboard/ops Instagram (Next.js) | [igsystem.md](sistemas/igsystem.md) |
| Content Pipeline | API, portal, farm, shipping (Python) | [content-pipeline.md](sistemas/content-pipeline.md) |
| LeoList Engine | Scraping/automação LeoList + agent v2 | [leolist-engine.md](sistemas/leolist-engine.md) |
| SNF Factory | App auxiliar (Administrator) | [snf-factory.md](sistemas/snf-factory.md) |
| Hivecrawl (código) | Compose Linux espelhado; não ativo aqui | [hivecrawl.md](sistemas/hivecrawl.md) |
| Túneis e watchdog | cloudflared + `watchdog-apps.json` | [hive-infra.md](sistemas/hive-infra.md) |

## URLs públicas (via Cloudflare)

| Hostname | Backend local |
|----------|----------------|
| `instagram.hivemarketingspace.com` | `http://127.0.0.1:3200` |
| `pipeline.hivemarketingspace.com` | `http://127.0.0.1:8871` (portal) |

Config em `C:\Hive\igsystem\cloudflared\` e `C:\Hive\hive-tunnels\`.

## Repositório Git no servidor

| Path | Remote |
|------|--------|
| `C:\Hive\igsystem` | `github.com/HiveeChris/IGsystem` (+ remote `ig-grabber`) |

`C:\leolist_engine` e demais áreas **sem** `.git` na descoberta (deploy por cópia ou scripts).

## Links

- [Conexões](conexoes.md) · [Operação](operacao.md) · [Riscos](riscos-e-decisoes.md) · [Glossário](glossario.md)
- [Setup worker Cursor](setup-worker-servidor.md)