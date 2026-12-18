Hive Monitor — janelinha para Windows 10/11

1. Extraia TODA a pasta para um lugar fixo (ex.: Documentos\HiveMonitor).
2. Abrir:
   a) Primeira vez (ou se o atalho sumiu): duplo clique em Iniciar-HiveMonitor.vbs — recria HiveMonitor.lnk com ícone e abre sem janela do CMD.
   b) Uso diário: duplo clique em HiveMonitor.lnk (ícone verde e vermelho; faixa escura na tela).
3. A faixa mostra status com fundo escuro; números em destaque. Passe o mouse em IGSystem ou Pipeline para um resumo rápido. O ↗ abre o mapa vivo na página do sistema.
4. Fechar: × na faixa, Alt+F4 ou pela barra de tarefas (ícone Hive Monitor).
5. Emergência (ver erro): na pasta, PowerShell e rode:
   powershell -NoProfile -ExecutionPolicy Bypass -STA -File .\HiveMonitor.ps1
6. Bloqueio do Windows: Mais informações > Executar assim mesmo, ou Propriedades > Desbloquear.

Logs: %LOCALAPPDATA%\HiveMonitor\launcher.log e widget.log
Opcional: HIVE_MONITOR_STATE_URL com a URL do state.json público.