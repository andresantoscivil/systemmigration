# Mapa Hive — clique aqui

Links e nomes de segredo. **Não** coloque valores de chave neste arquivo (repositório público).

## App Secrets (mapa `spam-checker`)

**[Abrir App Secrets](https://cursor.com/t/24891405/dashboard/apps/security/secrets)**

| Nome | Para quê |
|------|----------|
| `MONITOR_ADVISOR_AGENT_URL` | URL do assessor hospedado |
| `MONITOR_ADVISOR_BEARER` | Token do assessor |
| `MONITOR_STATE_ENCRYPTION_KEY` | Descriptografar `state-team.enc` — **mesma** chave nos [Cloud Agents Secrets](https://cursor.com/dashboard/cloud-agents/environments) do ambiente que roda `merge.py` |
| `MONITOR_ADMIN_PASSWORD` | Senha do chefe no app **Public** (cookie no servidor; não vai no JS nem no git). Troque nas Secrets se vazar. |

## Publicar para o chefe

1. Publish Settings do **spam-checker** → visibilidade **Public**.
2. Crie `MONITOR_ADMIN_PASSWORD` na tabela acima.
3. Republicação do app depois disso, se o deploy anterior ficou pendente.

**PT:** [spam-checker](https://spam-checker.apps.grok.bot)  
**EN (chefe):** [spam-checker/en](https://spam-checker.apps.grok.bot/en)

## Código do mapa

[`monitor/dashboard`](../monitor/dashboard)