Hive Monitor — janelinha para Windows 10/11

1. Extraia TODA a pasta para um lugar fixo (ex.: Documentos\HiveMonitor). Não abra os arquivos de dentro do zip sem extrair.
2. Para abrir (escolha UM):
   a) Duplo clique em HiveMonitor.lnk — atalho com ícone (dois pontinhos verde e vermelho).
   b) Se o atalho não fizer nada: duplo clique em Iniciar-HiveMonitor.vbs (sem janela preta do CMD).
3. A faixa some da vista se o PowerShell falhar. Teste de emergência: na pasta, Shift + botão direito > Abrir janela do PowerShell aqui e rode:
   powershell -NoProfile -ExecutionPolicy Bypass -STA -File .\HiveMonitor.ps1
   (sem -WindowStyle Hidden você vê o erro na tela.)
4. Fechar: botão × na faixa ou Alt+F4 com a janela em foco; também pela barra de tarefas (Hive Monitor).
5. Se o Windows bloquear: Mais informações > Executar assim mesmo, ou Propriedades > Desbloquear no zip/pasta.

Log de abertura: %LOCALAPPDATA%\HiveMonitor\launcher.log
Log da janelinha: %LOCALAPPDATA%\HiveMonitor\widget.log

Opcional: HIVE_MONITOR_STATE_URL com a URL do state.json público.