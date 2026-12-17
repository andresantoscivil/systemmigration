# Mapa de conexões

> **Status:** aguardando descoberta read-only no servidor.

Após o inventário, documentar aqui **quem fala com quem**: portas TCP/HTTP, bancos, filas, webhooks e jobs agendados.

## Formato sugerido (por integração)

| Origem | Destino | Protocolo / porta | Finalidade | Config / env (somente nomes) |
|--------|---------|-------------------|------------|------------------------------|
| ex.: `app-api` | ex.: `postgres:5432` | TCP | persistência | `DATABASE_URL` |

## Diagrama (template)

```mermaid
flowchart LR
  subgraph edge [Entrada]
    proxy[Proxy]
  end
  subgraph apps [Apps]
    A[SistemaA]
    B[SistemaB]
  end
  subgraph data [Dados]
    PG[(Postgres)]
    RD[(Redis)]
  end
  proxy --> A
  proxy --> B
  A --> PG
  B --> RD
  A -->|HTTP| B
```

## Cron e jobs assíncronos

_Listar timers systemd, crontabs e workers que disparam chamadas entre sistemas._

## Integrações externas

_Listar APIs de terceiros, e-mail, armazenamento de objetos, pagamentos, etc., sem URLs com tokens._