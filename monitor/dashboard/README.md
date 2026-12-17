# Hive · Mapa vivo

App do mapa de arquitetura do IGsystem e do Content Pipeline. Os balões mostram o estado da última varredura.

Como funciona, de onde vêm os dados e como pausar: [docs/monitor.md](../../docs/monitor.md).

```bash
npm install
npm run dev
```

O app lê o estado ao vivo do branch público `cursor/monitor-data-136a`. Se essa leitura falhar, abre no levantamento inicial de 17/12.
