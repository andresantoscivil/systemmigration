# Sistema: \<NOME\>

> Copiar este arquivo para `\<nome\>.md` após identificar cada aplicação no servidor.

## Resumo

_O que o sistema faz para o negócio (1–3 frases)._

## Como roda

| Item | Valor |
|------|--------|
| Host / path no servidor | |
| Runtime | ex.: Node, Python, PHP, JVM |
| Orquestração | ex.: systemd, Docker, PM2 |
| Porta(s) interna(s) | |
| URL pública | |
| Repositório Git | remote + branch padrão |

## Dependências

- **Bancos / cache:** _(somente nomes de DB e variáveis `DATABASE_*`, sem valores)_
- **Outros serviços internos:**
- **APIs externas:**

## Configuração

- Arquivos: ex.: `.env`, `config/*.yml` — listar paths e **nomes** de variáveis relevantes.
- Segredos: armazenados em _/ descrever mecanismo sem valores_.

## Ciclo de vida

- **Subir / parar / reiniciar:** comandos ou units systemd (documentar após descoberta).
- **Deploy:** link para seção em `docs/operacao.md` ou passos específicos.
- **Logs:** paths e comandos.

## Diagrama local (opcional)

```mermaid
flowchart LR
  user[Usuario] --> app[Este sistema]
  app --> db[(Dados)]
```

## Riscos e pontos frágeis

- _ex.: único ponto de falha, versão EOL, sem healthcheck_

## Histórico de mudanças relevantes

| Data | Mudança |
|------|---------|
| | |