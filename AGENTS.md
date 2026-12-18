# Regras compartilhadas — agentes no projeto systemmigration

Este arquivo orienta o **Cursor Cloud Agent** (e espelha `CLAUDE.md` para o Claude na VM do chefe). Objetivo: uma única fonte de verdade no Git, mudanças seguras e documentação em português.

## Idiomas

| Artefato | Idioma |
|----------|--------|
| Código, commits, nomes de branches, PRs | **Inglês** |
| Documentação em `docs/` | **Português** |
| Conversa com o operador (André) | **Português** |

## Links clicáveis para o operador

André não enxerga caminhos “só da VM” (ex.: `/cursor/stores/user`). Ao orientar:

1. **Arquivos do projeto** — cite sempre com link markdown para o path no repo, ex.: [docs/monitor-clique.md](docs/monitor-clique.md) ou `monitor/dashboard/README.md` em linha própria (sem prefixo de lista na mesma linha do fence).
2. **Painéis externos** — URL completa clicável: [App Secrets](https://cursor.com/t/24891405/dashboard/apps/security/secrets), PRs no GitHub, app publicado.
3. **Runbooks e secrets** — instruções duráveis em `docs/` (sem valores secretos); para senhas/chaves, formulário seguro do chat ou App Secrets, nunca colar valor no chat nem no git.
4. **Resumos** — preferir uma tabela “o quê | link” como em [docs/monitor-secrets-passo-a-passo.md](docs/monitor-secrets-passo-a-passo.md).

## Fonte da verdade

- O repositório **systemmigration** guarda documentação de arquitetura, decisões e runbooks.
- Código de cada aplicação permanece no **repositório da aplicação**; aqui só referenciamos paths no servidor, remotes e dependências.
- Após a descoberta inicial, **atualize** `docs/` quando souber de mudanças relevantes (novo serviço, nova integração, mudança de porta).

## Produção e servidor

- **Padrão: somente leitura** no servidor (inventário, logs, leitura de config).
- Escrita, restart, deploy, migração de banco ou `git pull` em produção exigem **aprovação explícita** do operador ou do chefe, por mensagem no chat.
- **Nunca** commitar segredos: senhas, tokens, chaves SSH, conteúdo de `.env`. Nos relatórios e na documentação, cite apenas **nomes** de variáveis.

## Fluxo de mudança

1. Operador descreve o objetivo em português.
2. Agente explica impacto com base em `docs/` (sistemas afetados, riscos, rollback).
3. Implementação no repo da aplicação; branch `cursor/<descricao>-136a` quando aplicável.
4. Pull request com descrição em inglês; resumo para o operador em português.
5. Deploy no servidor segue o processo documentado em `docs/operacao.md` (não improvisar).

## Self-hosted worker

- Tarefas no servidor rodam via **Cursor self-hosted worker** com a conta do operador.
- Worker em modo descoberta: sem instalar pacotes, sem editar arquivos, sem expor valores secretos.
- Coordenador na nuvem consolida relatórios e escreve em `docs/`.

## Documentação obrigatória ao alterar comportamento

- Atualizar o MD do sistema em `docs/sistemas/<nome>.md`.
- Atualizar `docs/conexoes.md` se mudar portas, APIs ou bancos.
- Registrar decisões e dúvidas em `docs/riscos-e-decisoes.md`.

## Branches deste repositório

- Prefixo: `cursor/`
- Sufixo do agente: `-136a`
- Exemplo: `cursor/architecture-docs-136a`

## Contatos e escalonamento

- Dúvidas de negócio ou risco em produção: escalar ao chefe antes de executar.
- Se a documentação contradizer o servidor, **priorize verificação no servidor** (read-only) e corrija os docs.

## Respostas ao operador (monitor)

- O operador prefere **respostas diretas**: uma frase + link; sem recapitular o que foi salvo ou feito.
- Links e nomes de segredo (sem valores) ficam em [`docs/monitor-clique.md`](docs/monitor-clique.md) no repositório; **não** usar user store para instruções operacionais.
- **Nunca** colar valores de segredo no chat; cite só o nome da variável e o link do painel.