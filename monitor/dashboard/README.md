# Hive · Mapa vivo

App do mapa de arquitetura do IGsystem e do Content Pipeline. Os balões mostram o estado da última varredura.

Como funciona, de onde vêm os dados e como pausar: [docs/monitor.md](../../docs/monitor.md).

```bash
npm install
npm run dev
```

O app lê `monitor/data/state.json` no branch `cursor/monitor-data-136a` (arquivo público, sem incidentes). Com login da equipe, o servidor também lê `state-team.enc` usando `MONITOR_STATE_ENCRYPTION_KEY`. Se a leitura falhar, abre no levantamento inicial de 17/12.
