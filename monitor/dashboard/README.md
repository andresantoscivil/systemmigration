# Hive · Mapa vivo

App do mapa de arquitetura do IGsystem e do Content Pipeline. Os balões mostram o estado da última varredura.

Como funciona, de onde vêm os dados e como pausar: [docs/monitor.md](../../docs/monitor.md).

```bash
npm install
npm run dev
```

O app lê `monitor/data/state.json` no branch `cursor/monitor-data-136a` (arquivo público, sem incidentes). Com acesso completo (login ou senha de visitante), o servidor lê `state-detail.enc` com o App Secret pessoal `MONITOR_DETAIL_ENCRYPTION_KEY`. Se a leitura falhar, abre no levantamento inicial de 17/12.
