# Operação, deploy e rollback

> **Status:** aguardando descoberta. Preencher com o processo **real** usado hoje no servidor.

## Princípios (já acordados)

- Produção: **somente leitura** para agentes, salvo aprovação explícita.
- Toda mudança de código via **PR** no repositório da aplicação.
- Documentar aqui o caminho de deploy que o chefe já utiliza (systemd, Docker, PM2, CI, etc.).

## Checklist pós-descoberta

- [ ] Como obter a versão em produção (commit / tag / imagem Docker)
- [ ] Comando ou pipeline de deploy
- [ ] Onde ficam logs (paths e `journalctl` units)
- [ ] Backup de banco e arquivos — frequência e restore de teste
- [ ] Rollback — passo a passo
- [ ] Janela de manutenção e dependências (cache, filas)

## Logs (a documentar)

| Sistema | Local / comando | Retenção |
|---------|-----------------|----------|
| _TBD_ | | |

## Deploy (a documentar)

```text
# Exemplo — substituir pelo procedimento real
# 1. merge PR
# 2. ssh ...
# 3. git pull / docker compose pull && up -d
```

## Rollback (a documentar)

```text
# Exemplo — substituir pelo procedimento real
```