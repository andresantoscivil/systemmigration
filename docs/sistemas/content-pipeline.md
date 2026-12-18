# Content Pipeline (Hive)

Linha de produção de conteúdo: vídeos originais do ERP Alias → cópias únicas no washer (GPU RunPod) → packs de 20 → shipments de 3 dias no Google Drive → telefones da phone farm (e distribuição X via API).

> **Apresentação interativa (Canvas):** [Content Pipeline — apresentação da arquitetura](https://cursor.com/canvas/store-c0b8481b-37f7-4464-b6a8-613ffacf4dbf/6261c7ac-ee52-4184-9713-3ba9a9a6d5cd)
> **Mapa vivo:** os mesmos balões, atualizados a cada 30 min com o que está acontecendo. Ver [docs/monitor.md](../monitor.md).
> Diagramas, fluxos, gráficos de falha e mapa de onde mexer. Este arquivo é o resumo em texto.

## Estado em 2026-12-17 (BRT)

| Item | Situação |
|------|----------|
| Serviços | 4 no ar; 0 crashes nas últimas ~25 h |
| Git | **Não existe** — sem histórico nem rollback |
| Backup | **Nenhum automático** (`HiveUploadTask` desabilitada); bancos ~310 MB e segredos sem cópia |
| Batches com falha | 74 de 693 (58 em dezembro, quase todos no washer) |
| Túnel | Tráfego real ainda passa pelo túnel legado; troca de DNS pendente |

## Onde roda

| Serviço | Porta | Arquivo | Papel |
|---------|-------|---------|-------|
| Pipeline API | 8865 | `pipeline.py` | ERP, batches no washer, cópias, claims (48 rotas) |
| Portal | 8871 | `portal.py` | Login + reverse proxy; **único exposto** (37 rotas) |
| Shipping | 8873 | `shipping_service.py` | Shipments de 3 dias + upload ao Drive (14 rotas) |
| Farm Bridge | 8867 | `farm_bridge.py` | Push do link para os telefones (9 rotas) |
| pack_manage | 8870 | — | **Parado** (botão "delete pack" falha) |
| automation | 8872 | — | **Parado** (aba Automation dá 502) |

- Path: `C:\Hive\content-pipeline`. Todos escutam só em `127.0.0.1`.
- URL pública: `pipeline.hivemarketingspace.com` → portal. Túneis em `C:\Hive\hive-tunnels\` (`hive-pipeline` novo, `hive-legacy` com o tráfego real).
- Stack: Python 3.12.10 e ffmpeg embarcados (`runtime\`), Flask 3.1.3 (servidor de desenvolvimento), 30 arquivos `.py` (11.468 linhas), SPA em JS puro.

## Como os serviços conversam

- HTTP local: portal → 8865 / 8867 / 8873 (injeta CSRF e `X-Distribution-Key`).
- Import direto: shipping e farm importam `pipeline.py` (efeitos colaterais na importação).
- SQLite compartilhado: shipping grava `pipeline.claims` via `ATTACH`; farm apaga claims.
- Arquivos: `storage\`, `distribution-key.txt`, locks de upload.

## Fluxos

1. **Catálogo** — sync/scan do ERP; links de download expiram em ~4 h (`link_keeper` a cada 10 min).
2. **Variantes** — reserva originais → baixa do S3 → envia ao washer (grava `submission_unconfirmed` antes do POST pago) → poll → cópias em `storage\o_*.mp4` → done/partial/failed.
3. **Pack de 20** — `storage-keeper` sobe pastas de 20 ao Drive (2.625 packs).
4. **Shipment 3 dias** — 9 packs = 3 posts/dia × 3 dias × 20 contas = 180 arquivos `{phone}_{P}{D}{AA}.mp4`; fila de upload com 3 slots e backoff.
5. **Entrega à farm** — lock por telefone, checa slot livre, envia link, re-poll → `delivered` ou `push_uncertain`.
6. **Distribuição X** — máquina externa usa `catalog/ready/take` com `X-Distribution-Key` (177 shipments).

## Dados (11 SQLite, ~310 MB + 39 MB WAL)

| Banco | Tamanho | Destaques |
|-------|---------|-----------|
| `pipeline.db` | 216 MB | outputs 93.465, claims 83.880, assets 24.130, batches 693, models 57 |
| `shipping-packs.sqlite3` | 68 MB | shipments 469, shipment_items 83.880, upload_jobs 464 |
| `drive-folder-packs.sqlite3` | 19 MB | folder_packs 2.625, folder_pack_files 52.271 |
| `farm-bridge.db` | 6,5 MB | deliveries 441, mappings 50, phone_activity 51 |
| `portal-users.sqlite3` | 0,1 MB | users 5, sessions 59 |

Legados/vazios: `automation`, `drive-packs`, `cloud-pack-manifest`, dois arquivos de 0 byte.

## Integrações e segredos (somente nomes)

| Serviço | Arquivo | Chaves |
|---------|---------|--------|
| ERP Alias + S3 | `secrets.json` | `erp_base`, `erp_key` |
| Washer (variants.hivespoof.com, RunPod) | `secrets.json` | `variant_base`, `variant_token` |
| Google Drive v3 | `google-service-account.env` | `GOOGLE_SA_CLIENT_EMAIL`, `GOOGLE_SA_PRIVATE_KEY` |
| Phone farm | `farm-session.json` | `farm_auth` (cookie de navegador, **sem renovação**) |
| Portal | `portal-secret`, `.env.local` | `SECRET_KEY`, `SESSION_COOKIE_SECURE` |
| API X | `distribution-key.txt` | reescrito a cada start do pipeline |

IDs de pastas do Drive estão fixos no código.

## O que quebra (e como foi resolvido)

Histórico reconstruído dos bancos e de 67 comentários de correção (sem Git). Logs cobrem só ~25 h porque `RESTART_STACK` os trunca.

Batches por mês (concluídos / parciais / falha): out 47/0/0, nov 325/7/16, dez 234/6/58.

| Categoria | Status | Evidência e solução |
|-----------|--------|---------------------|
| GPU do washer (RunPod) | Mitigado | 35 batches; originais devolvidos, retry/top-up manual; **sem retry automático** |
| Upload ao washer | Resolvido | 28 timeouts + 3 reset/SSL; upload resumível acima de 90 MB |
| Vídeo > 30 s | **Aberto** | 5 recusas; falta checagem com ffprobe |
| Links do ERP expirados | Resolvido | `link_keeper`, rescan completo, remapear telefone |
| Drive 404 / 5xx | Resolvido | Fila durável (3 slots, lease, backoff), SHA-256, cópia server-side |
| Estado incerto na farm | Resolvido | Lock por telefone, falha fechada, re-poll, `/api/farm/reconcile` |
| Lentidão e 502 | Parcial | Índice de claims, contagens otimizadas; agregações ainda em Python |
| Ambiente na migração | Resolvido | `utf-8-sig`, `PYTHONIOENCODING`, `SESSION_COOKIE_SECURE=false`, `paths.py` |
| Funcionalidades mortas | **Aberto** | 8870/8872 parados; rotas `/api/settings/poll`, `/api/niche-folders`, `/media` sem backend |

Logs atuais: 370 linhas de erro nos túneis (191 conexões abortadas no legado); 9 eventos + 2 SyntaxWarnings nos serviços.

## Operação

- Subir: watchdog (tarefa `HivePipeline-Watchdog`, a cada 30 s, lock na porta 8879).
- Reiniciar tudo: `RESTART_STACK.bat` (**apaga os logs** — copie antes).
- Parar: desabilitar a tarefa, matar o `pythonw` do watchdog, depois os serviços (ou criar `PIPELINE-MOVED-TO-SERVER.txt`).
- Não reiniciar o 8865 no meio de uma submissão; depois de reiniciar o 8867, checar `push_uncertain`.
- Testes: `runtime\python\python.exe -m pytest -q` (44 testes). Sem lint nem CI.
- Logs: `logs\api.log`, `portal.err.log` (acessos do portal), `shipping.log`, `farm.log`, `watchdog.log`.

## Onde mexer

- **Pode mexer:** novo endpoint no pipeline (o portal já repassa `/api/<path>`), endpoint na farm (`/bridge/farm/<path>`), nova aba na SPA (incrementar `?v=`), destinos em `pack-destinations`.
- **Com cuidado:** endpoints do shipping (`@authed`), tipos de shipment (dias 1–10, posts 1–10, contas 1–20), constantes de tempo, páginas do portal.
- **Só com o chefe:** máquina de estados de batches (jobs pagos), claims entre bancos, imports de `pipeline.py`/monkeypatch, nomes de arquivo por telefone.

## Ideias priorizadas

1. **Urgente:** colocar o código em Git (repo privado, `.gitignore` para segredos/bancos/storage/logs).
2. **Urgente:** backup diário dos 5 bancos ativos + cópia cifrada dos segredos fora do servidor.
3. Alertas (batch failed, upload com erro, `push_uncertain`, cookie da farm, túnel).
4. Watchdog com `/health`, backoff e limite de restarts.
5. ffprobe ≤ 30 s + retry automático de GPU.
6. Rotação de logs sem truncar no restart.
7. Agregações em SQL + waitress no lugar do servidor dev.
8. Segurança: `hmac.compare_digest`, rotas públicas, CSP, atualizar cloudflared.
9. Ligar ou remover 8870/8872 e rotas mortas; concluir troca de DNS.
10. pytest + ruff em pre-commit; README atualizado (cita 22 GB e `_archive` inexistente).
