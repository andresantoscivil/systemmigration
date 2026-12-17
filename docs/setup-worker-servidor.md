# Conectar o servidor como worker self-hosted (Cursor)

Este guia é o **Passo 1** do projeto de assessoria de arquitetura. Execute no servidor do seu chefe **com o aval dele**.

## Objetivo

Permitir que o agente na nuvem (Cursor Cloud Agent) envie tarefas **somente leitura** para um processo rodando **no servidor**, sem expor senhas no chat e sem dar push no GitHub a partir da máquina de produção.

## Pré-requisitos

- Acesso SSH ao servidor (usuário Linux recomendado **sem** `sudo`).
- Sua conta Cursor (não a do seu chefe), com CLI instalada.
- `tmux` instalado (para o worker continuar após você desconectar do SSH).

## Segurança

1. **Não** use `root`. Prefira um usuário dedicado, por exemplo `cursor-read`.
2. **Não** adicione esse usuário ao grupo `docker` (equivale a root).
3. Conceda apenas leitura nos diretórios das aplicações (`chmod` / ACL / grupo compartilhado).
4. O worker **não** precisa de token do GitHub nem de permissão de escrita em `/var/www`, `/opt`, etc.

## Instalação da Cursor CLI

Siga a documentação oficial: [My machines (self-hosted workers)](https://cursor.com/docs/cloud-agent/self-hosted/my-machines).

Resumo típico:

```bash
# No servidor, como seu usuário (ex.: cursor-read)
curl -fsSL https://cursor.com/install.sh | sh
# ou o método indicado na doc na data da instalação

agent login
# Autentique com SUA conta Cursor no navegador ou no fluxo indicado pela CLI
```

## Iniciar o worker em sessão persistente

```bash
tmux new-session -s cursor-worker
agent worker start
```

- Para desanexar: `Ctrl+b` depois `d`.
- Para voltar: `tmux attach -t cursor-worker`.
- O worker só aparece na lista enquanto `agent worker start` estiver rodando.

## Verificação

1. No chat do agente na nuvem, peça: *“lista os self-hosted workers”*.
2. Aprove o cartão de acesso quando o coordenador solicitar (`RequestAccess`).
3. A descoberta de arquitetura começa automaticamente após a aprovação.

## O que o worker **não** fará nesta fase

- Reiniciar serviços, editar arquivos, instalar pacotes ou fazer deploy.
- Copiar valores de `.env`, senhas, tokens ou chaves privadas para relatórios.
- Fazer `git push` a partir do servidor.

## Problemas comuns

| Sintoma | Ação |
|--------|------|
| Worker não aparece na lista | Confirme que `agent worker start` está ativo no `tmux` e que fez `agent login` |
| Acesso negado a pastas do app | Peça ao admin read-only no path do código |
| Sessão cai ao fechar SSH | Use `tmux` como acima |

## Próximo passo

Avise no chat: **“worker no ar”**. O agente confirma a conexão, pede aprovação e executa o inventário (Passo 2 do plano).