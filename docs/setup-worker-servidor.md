# Conectar o servidor como worker self-hosted (Cursor)

Este guia é o **Passo 1** do projeto de assessoria de arquitetura. Execute no servidor do seu chefe **com o aval dele**.

## Objetivo

Permitir que o agente na nuvem (Cursor Cloud Agent) envie tarefas **somente leitura** para um processo rodando **no servidor**, sem expor senhas no chat e sem dar push no GitHub a partir da máquina de produção.

Documentação oficial: [My machines (self-hosted workers)](https://cursor.com/docs/cloud-agent/self-hosted/my-machines).

## Linux vs Windows

| SO | Instalação | Worker |
|----|------------|--------|
| **Linux** / macOS / WSL | `curl https://cursor.com/install -fsS \| bash` | `cursor-agent worker start` (+ `tmux` para persistir) |
| **Windows** (PowerShell nativo) | ver seção abaixo | `cursor-agent worker start` (manter janela aberta ou serviço) |

> **Erro comum no Windows:** `curl ... | sh` **não funciona** no PowerShell — `sh` não existe. Use o comando `irm ... | iex` abaixo.

---

## Windows Server / Windows (PowerShell como Administrator ou usuário dedicado)

Abra **PowerShell** (não precisa ser Admin para instalar, mas use conta com acesso de leitura às pastas das apps).

### 1. Instalar a CLI

```powershell
irm 'https://cursor.com/install?win32=true' | iex
```

Confirme:

```powershell
cursor-agent --version
```

Se `cursor-agent` não for reconhecido, feche e reabra o PowerShell ou confira se o instalador adicionou o path do usuário.

### 2. Login (sua conta Cursor)

```powershell
cursor-agent login
```

### 3. (Opcional) Diretório do código

Se o projeto não está na pasta atual, aponte o worker para o checkout:

```powershell
cursor-agent worker start --worker-dir 'C:\caminho\para\seu\repo'
```

### 4. Iniciar o worker e manter rodando

```powershell
cursor-agent worker start --name "servidor-empresa"
```

- O processo precisa **continuar aberto**. Se fechar o PowerShell, o worker some da lista.
- Para deixar em segundo plano na mesma sessão (nova janela):

```powershell
Start-Process powershell -ArgumentList '-NoExit', '-Command', 'cursor-agent worker start --name servidor-empresa'
```

- **Inventário read-only no Windows:** use comandos PowerShell (`Get-Service`, `Get-NetTCPConnection`, `docker ps`, IIS, Task Scheduler) — o script bash `docs/discovery/checklist-readonly.sh` é só para Linux.

### Segurança (Windows)

- Prefira um usuário **sem** privilégios de administrador, com ACL de leitura nas pastas das aplicações.
- Evite rodar o worker como `Administrator` em produção, se possível.
- O worker não precisa de credencial de push no GitHub.

---

## Linux (SSH)

### Pré-requisitos

- Usuário Linux **sem** `sudo` (ex.: `cursor-read`).
- `tmux` para o worker continuar após desconectar do SSH.

### 1. Instalar a CLI

```bash
curl https://cursor.com/install -fsS | bash
cursor-agent --version
```

### 2. Login

```bash
cursor-agent login
```

### 3. Worker em `tmux`

```bash
tmux new-session -s cursor-worker
cursor-agent worker start --name "servidor-empresa"
```

- Desanexar: `Ctrl+b` depois `d`.
- Voltar: `tmux attach -t cursor-worker`.

### Segurança (Linux)

1. Não use `root`.
2. Não coloque o usuário no grupo `docker` (equivale a root).
3. Somente leitura nos diretórios das aplicações.

---

## Verificação (qualquer SO)

1. No chat do agente na nuvem: *“worker no ar”* ou *“lista self-hosted workers”*.
2. Aprove o cartão de acesso quando o coordenador solicitar.
3. A descoberta de arquitetura segue na fase read-only.

Diagnóstico na máquina:

```text
cursor-agent worker debug
```

## O que o worker **não** fará nesta fase

- Reiniciar serviços, editar arquivos, instalar pacotes ou fazer deploy.
- Copiar valores de `.env`, senhas, tokens ou chaves privadas para relatórios.
- `git push` a partir do servidor.

## Problemas comuns

| Sintoma | Ação |
|--------|------|
| `sh` não reconhecido (Windows) | Use `irm 'https://cursor.com/install?win32=true' \| iex` — **não** use `install.sh \| sh` |
| Worker não aparece | `cursor-agent worker start` ainda rodando? Mesma conta que no Grok Build? |
| CLI não encontrada | Reabra o terminal após instalar; rode `cursor-agent --version` |
| Acesso negado a pastas | Ajustar permissões NTFS (Windows) ou POSIX (Linux) |

## Próximo passo

Avise no chat: **“worker no ar”**. O agente confirma a conexão, pede aprovação e executa o inventário (Passo 2 do plano).