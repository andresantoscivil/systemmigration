# Mapa Hive — clique aqui

Links e nomes de segredo. **Não** coloque valores de chave neste arquivo (repositório público).

**Passo a passo (só links clicáveis):** [monitor-secrets-passo-a-passo.md](monitor-secrets-passo-a-passo.md)

## App Secrets (mapa `spam-checker`) — pessoais (app Public)

**[Abrir App Secrets](https://cursor.com/t/24891405/dashboard/apps/security/secrets)**

| Nome | Para quê |
|------|----------|
| `MONITOR_ADVISOR_AGENT_URL` | URL do assessor hospedado (já cadastrado) |
| `MONITOR_ADVISOR_BEARER` | Token do assessor (já cadastrado) |
| `ADMIN_PASSWORD` | Senha do chefe / visitante (App Secret **pessoal**; cookie no servidor) |
| `MONITOR_DETAIL_ENCRYPTION_KEY` | Descriptografar `state-detail.enc` no app (**pessoal**; mesma chave no ambiente Cloud Agent que roda `merge.py`) |

O app **não** usa mais nos secrets do publish: `MONITOR_ADMIN_PASSWORD` nem `MONITOR_STATE_ENCRYPTION_KEY` (eram de time e bloqueavam **Make App Public**).

Textos de operação do mapa (caminhos `C:\Hive\…`, nomes de variáveis `.env`) ficam em [`monitor/help/node-help-team.json`](../monitor/help/node-help-team.json) no repositório; o merge grava `monitor/data/node-help-detail.enc` (mesma chave `MONITOR_DETAIL_ENCRYPTION_KEY`). O pacote publicado do app só traz descrições públicas.

## Cloud Agents (varredura / merge)

No ambiente do worker/agente que faz merge no branch `cursor/monitor-data-136a`:

| Nome | Para quê |
|------|----------|
| `MONITOR_DETAIL_ENCRYPTION_KEY` | Gera `monitor/data/state-detail.enc` (mesmo valor do App Secret pessoal acima) |
| `MONITOR_STATE_ENCRYPTION_KEY` | (opcional) legado `state-team.enc` só no agente |

## Publicar para o chefe

1. Publish Settings do **spam-checker** → **Make App Public** (deve passar após este ajuste).
2. App Secrets pessoais: `ADMIN_PASSWORD` + `MONITOR_DETAIL_ENCRYPTION_KEY` (remova os dois nomes antigos de time se o painel ainda os mostrar).
3. Na migração, use o **mesmo valor** da antiga `MONITOR_STATE_ENCRYPTION_KEY` em `MONITOR_DETAIL_ENCRYPTION_KEY` (já existe `state-detail.enc` copiado do team no branch de dados). Com chave nova, espere uma varredura regravar o arquivo.

**PT:** [spam-checker](https://spam-checker.apps.grok.bot)  
**EN (chefe):** [spam-checker/en](https://spam-checker.apps.grok.bot/en)

## Código do mapa

[`monitor/dashboard`](../monitor/dashboard)