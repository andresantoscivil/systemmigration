# Mapa Hive — clique aqui

Links e nomes de segredo. **Não** coloque valores de chave neste arquivo (repositório público).

## App Secrets (mapa `spam-checker`)

**[Abrir App Secrets](https://cursor.com/t/24891405/dashboard/apps/security/secrets)**

| Nome | Para quê |
|------|----------|
| `MONITOR_ADVISOR_AGENT_URL` | URL do assessor hospedado |
| `MONITOR_ADVISOR_BEARER` | Token do assessor |
| `MONITOR_STATE_ENCRYPTION_KEY` | Descriptografar `state-team.enc` — **mesma** chave nos [Cloud Agents Secrets](https://cursor.com/dashboard/cloud-agents/environments) do ambiente que roda `merge.py` |

## App publicado

**[spam-checker](https://spam-checker.apps.grok.bot)**

## Código do mapa

[`monitor/dashboard`](../monitor/dashboard)