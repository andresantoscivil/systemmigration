# Riscos, dívida técnica e decisões

> **Status:** aguardando descoberta.

## Riscos conhecidos (projeto de documentação)

| Risco | Mitigação |
|-------|-----------|
| Worker com permissões amplas (docker/sudo) | Usuário read-only; evitar grupo `docker` |
| Segredos em relatórios | Só nomes de variáveis; revisar antes de commit |
| Doc desatualizada vs produção | Re-inventário periódico; atualizar MDs em cada PR que mude infra |

## Perguntas para o chefe (após inventário)

1. Quais sistemas são **críticos** (SLA, horário de pico)?
2. Onde está o **ambiente de staging** (se existir)?
3. Quem aprova **deploy em produção**?
4. Existe **monitoramento/alerta** (Prometheus, Datadog, Uptime, etc.)?
5. Política de **backup e restore** testado?

## Decisões registradas

| Data | Decisão | Responsável | Notas |
|------|---------|-------------|-------|
| 2026-12-17 | Documentação centralizada em `systemmigration`; código em inglês, docs em PT | André + agentes | Ver `AGENTS.md` |

## Dívida técnica (a preencher)

_Listar após revisão do código e da infra no servidor._