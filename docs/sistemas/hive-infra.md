# Infra Hive: túneis Cloudflare e watchdog

Componentes compartilhados em `C:\Hive\`.

## Watchdog

- Arquivo: `C:\Hive\watchdog-apps.json`
- Define apps IGsystem (web, worker, tunnel) e pipeline.
- Tarefa: **`HivePipeline-Watchdog`** em `C:\Hive\content-pipeline`.

## Túneis cloudflared

| Config | Log | Papel |
|--------|-----|--------|
| `C:\Hive\hive-tunnels\hive-pipeline.yml` | `hive-pipeline.log` | `pipeline.hivemarketingspace.com` → `127.0.0.1:8871` |
| `C:\Hive\hive-tunnels\hive-legacy.yml` | `hive-legacy.log` | Legado — revisar migração |
| `C:\Hive\igsystem\cloudflared\config.yml` | `igsystem\logs\tunnel.log` | `instagram.hivemarketingspace.com` → `127.0.0.1:3200` |

Credenciais referenciadas nos YAML (arquivos `*.json` junto aos configs) — **não versionar**.

## Métricas

Processos `cloudflared` em `127.0.0.1:20301`, `20303`, `20304`.

## Ferramentas

- `C:\Hive\nodejs\` — Node para IGsystem
- Subpastas `igsystem\tools\*` com READMEs