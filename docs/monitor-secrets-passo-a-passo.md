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

### Onde está a chave (sem pasta no seu PC, sem valor no git)

- No [App Secrets](https://cursor.com/t/24891405/dashboard/apps/security/secrets), a linha **`MONITOR_STATE_ENCRYPTION_KEY`** (time / Alias Media) **é** a chave do merge. O painel **não mostra o valor** de novo — só o nome.
- **`MONITOR_DETAIL_ENCRYPTION_KEY` ainda não existe** — você **cria** no formulário seguro (secret **pessoal**) com **o mesmo valor** que `MONITOR_STATE_ENCRYPTION_KEY`. Não há arquivo no GitHub com esse valor; no git só existe o blob cifrado [`state-detail.enc`](https://github.com/andresantoscivil/systemmigration/blob/cursor/monitor-data-136a/monitor/data/state-detail.enc) no branch [`cursor/monitor-data-136a`](https://github.com/andresantoscivil/systemmigration/tree/cursor/monitor-data-136a).
- Se você não tiver o valor salvo: peça a quem criou a secret de time (Alias Media) ou use a rotação no final deste doc.

1. **No chat do agente**, quando aparecer o card **App Secrets** (formulário seguro), preencha:
   - **`ADMIN_PASSWORD`** — escolha a senha do chefe (qualquer valor forte; não vai no git).
   - **`MONITOR_DETAIL_ENCRYPTION_KEY`** — **mesmo valor** que a secret de time `MONITOR_STATE_ENCRYPTION_KEY` (quem criou em 17/12 guardou na criação; o ícone de copiar ao lado do nome no App Secrets **às vezes** cola o valor — teste num bloco de notas).
2. No mesmo formulário, **confirme remover** do app: `MONITOR_ADMIN_PASSWORD` e `MONITOR_STATE_ENCRYPTION_KEY`.
3. Em **[Cloud Agents Secrets](https://cursor.com/dashboard/cloud-agents/environments)** do ambiente que roda `merge.py`, crie **`MONITOR_DETAIL_ENCRYPTION_KEY`** com o **mesmo** valor do passo 1.
4. No painel do app → **Publish Settings** → **Make App Public** (depois que os secrets pessoais estiverem salvos).
5. Link pro chefe (inglês): [https://spam-checker.apps.grok.bot/en](https://spam-checker.apps.grok.bot/en) + a senha do passo 1.

## Se não aparecer formulário no chat

Abra [App Secrets](https://cursor.com/t/24891405/dashboard/apps/security/secrets) manualmente e crie as duas secrets **pessoais** com os nomes acima. Remova as duas antigas de **time** ligadas ao mapa, se ainda estiverem listadas no app.

## Se você não copia a `MONITOR_STATE_ENCRYPTION_KEY` (permissão)

Secret de **time** criada por outra pessoa (ex.: Alias Media) **não mostra o valor** no [App Secrets](https://cursor.com/t/24891405/dashboard/apps/security/secrets) — não é bug do seu projeto nem do git.

1. No formulário seguro, em **`MONITOR_DETAIL_ENCRYPTION_KEY`**, digite **uma senha aleatória curta** (64 caracteres; ex. `openssl rand -hex 32` no terminal do **seu** Mac — **não** cole o arquivo `.enc`).
2. A **mesma** string no [Cloud Agents do environment](https://cursor.com/dashboard/cloud-agents/environments/e/a48b44c5-fa3d-11f1-88af-d6c969ff3bb3) como `MONITOR_DETAIL_ENCRYPTION_KEY`.
3. **Remover** `MONITOR_ADMIN_PASSWORD` e `MONITOR_STATE_ENCRYPTION_KEY` do app e **Salvar**.
4. No chat: *“chave detail salva”* — o agente recifra [`state-detail.enc`](https://github.com/andresantoscivil/systemmigration/blob/cursor/monitor-data-136a/monitor/data/state-detail.enc) com essa chave (não precisa da antiga).

Alternativa: pedir a um admin da Alias Media para criar `MONITOR_DETAIL_ENCRYPTION_KEY` (time) com o mesmo valor interno de `MONITOR_STATE_ENCRYPTION_KEY`.

## Pedir ajuda ao agente

No chat, escreva: *“dispara de novo o bind das App Secrets do monitor”* — ele reabre o fluxo. Peça também: *“resumo só com links clicáveis”*; o projeto pede isso em [AGENTS.md](../AGENTS.md).