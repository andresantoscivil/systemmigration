# Mapa Hive — preencher secrets (passo a passo)

**Valores de senha/chave nunca vão neste repositório.** O agente dispara um **formulário seguro** no chat; é lá que você cola ou digita.

## Links que você pode abrir direto

| O quê | Onde clicar |
|--------|-------------|
| App Secrets do spam-checker | [Abrir App Secrets](https://cursor.com/t/24891405/dashboard/apps/security/secrets) |
| Painel do app publicado | [spam-checker no Grok Build](https://cursor.com/t/24891405/dashboard/apps/spam-checker.apps.grok.bot) |
| Cloud Agents (merge / varredura) | [Environments / secrets](https://cursor.com/dashboard/cloud-agents/environments) |
| Índice de nomes de variáveis | [monitor-clique.md](monitor-clique.md) |
| Documentação do mapa | [monitor.md](monitor.md) |

## O que fazer (ordem)

Quando o agente gerar a pasta clicável **`monitor/dashboard/.local-secrets/`** (só na sua máquina/VM do agente, **não** vai pro GitHub), abra os `.txt` e copie para o formulário.

1. **No chat do agente**, quando aparecer o card **App Secrets** (formulário seguro), preencha:
   - **`ADMIN_PASSWORD`** — use `ADMIN_PASSWORD_sugestao_chefe.txt` ou escolha outra senha.
   - **`MONITOR_DETAIL_ENCRYPTION_KEY`** — copie de `MONITOR_DETAIL_ENCRYPTION_KEY.txt` (é a chave que o ambiente do agente já usava no merge; **não** fica visível no painel do Cursor depois de salva).
2. No mesmo formulário, **confirme remover** do app: `MONITOR_ADMIN_PASSWORD` e `MONITOR_STATE_ENCRYPTION_KEY`.
3. Em **[Cloud Agents Secrets](https://cursor.com/dashboard/cloud-agents/environments)** do ambiente que roda `merge.py`, crie **`MONITOR_DETAIL_ENCRYPTION_KEY`** com o **mesmo** valor do passo 1.
4. No painel do app → **Publish Settings** → **Make App Public** (depois que os secrets pessoais estiverem salvos).
5. Link pro chefe (inglês): [https://spam-checker.apps.grok.bot/en](https://spam-checker.apps.grok.bot/en) + a senha do passo 1.

## Se não aparecer formulário no chat

Abra [App Secrets](https://cursor.com/t/24891405/dashboard/apps/security/secrets) manualmente e crie as duas secrets **pessoais** com os nomes acima. Remova as duas antigas de **time** ligadas ao mapa, se ainda estiverem listadas no app.

## Pedir ajuda ao agente

No chat, escreva: *“dispara de novo o bind das App Secrets do monitor”* — ele reabre o fluxo. Peça também: *“resumo só com links clicáveis”*; o projeto pede isso em [AGENTS.md](../AGENTS.md).