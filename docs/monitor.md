# Mapa vivo (Hive)

**Links rápidos (secrets, app ao vivo):** [monitor-clique.md](monitor-clique.md). Progresso do mapa: [monitor-progresso.md](monitor-progresso.md).

App com os mapas de arquitetura do **IGsystem** e do **Content Pipeline**. Cada balão mostra se aquele pedaço está normal e, quando algo estranho aparece no log ou numa checagem, uma frase curta do que aconteceu.

O app fica em [`monitor/dashboard`](../monitor/dashboard). A varredura que alimenta os balões é somente leitura e está em [`monitor/scan`](../monitor/scan).

## O que você vê

- Dois mapas, iguais aos das apresentações: IGsystem e Content Pipeline.
- Anel do balão: verde (normal), amarelo (atenção), vermelho (falha), cinza (sem dado ou parado de propósito).
- O número no canto do balão é quantos problemas estão abertos ali.
- Clique no balão: a frase atual, as últimas 24 h e cada ocorrência (hora em BRT, resumo e um trecho curto do log).
- A lista à esquerda junta os problemas dos dois sistemas. "Só problemas" esmaece o que está normal.
- Se a última varredura tiver mais de 40 minutos, aparece a faixa "sem varredura".

Enquanto o app não consegue ler o arquivo ao vivo, ele mostra o levantamento de 17/12 marcado como dados iniciais.

## De onde vêm os dados

Nada é instalado no servidor e nenhuma pasta de produção é alterada.

1. A cada 30 minutos o agente pede uma varredura ao worker que já está no servidor.
2. O worker roda `monitor/scan/scan.py` com o Python embarcado do Content Pipeline (`C:\Hive\content-pipeline\runtime\python\python.exe`). O script só lê: HTTP local, `/ready` dos túneis, processos, bancos SQLite em `?mode=ro` e o trecho novo de cada log.
3. O resultado volta para cá. `merge.py` mantém o histórico completo em memória e grava no branch `cursor/monitor-data-136a`:
   - `monitor/data/state.json` — **público**: cores e horários, sem incidentes nem texto sensível (serve o app anônimo e a janelinha).
   - `monitor/data/state-team.enc` — detalhe criptografado (AES-GCM) para o app quando há login da equipe; exige `MONITOR_STATE_ENCRYPTION_KEY` nas App Secrets do mapa e a mesma chave no ambiente do agente que roda o `merge.py`.
4. O app lê o JSON público sempre; membros da equipe recebem o estado completo só no servidor (descriptografia). Se a leitura falhar, continua no levantamento inicial.

Uma vez por hora a varredura também testa a chave do Google (gera um token e descarta) e o saldo da TikHub (`get_user_info`, grátis). Saldo abaixo de US$ 100 fica em atenção.

Os logs do IGsystem não têm horário, então a varredura guarda o tamanho de cada arquivo e lê só o que chegou depois. Se o arquivo encolher (o `RESTART_STACK` apaga os logs), ela lê do início e registra "logs reiniciados".

## O que não entra

- Código dos sistemas, nomes de contas e valores de segredo. O script corta e-mails, tokens e nomes entre colchetes antes de devolver o texto.
- Alertas no celular e qualquer correção automática.

## Janelinha no Windows

No mapa, use **Baixar janelinha** (`/janelinha/hive-janelinha.zip`). No Windows 10 ou 11: extraia a pasta e dê dois cliques no atalho **Hive Monitor** (ícone com dois pontos; PowerShell oculto, sem janela preta do CMD). A janela aparece na barra de tarefas; nos primeiros segundos mostra **Iniciando…** e depois a faixa fica sempre por cima, **sem barra escura nos status**: ponto verde, amarelo ou vermelho; o número ao lado é quantos componentes estão em falha ou atenção. Arraste pelas áreas vazias ao redor dos textos. Clique no nome para o resumo; **↗** abre o site do sistema. O Windows avisa quando um problema abre e repete o aviso a cada hora enquanto ele continuar. Os fontes estão em [`monitor/widget`](../monitor/widget); o zip é gerado com `monitor/widget/build-zip.sh` (inclui `hive-monitor.ico` e `Hive Monitor.lnk`).

## Como pausar

Não há tarefa no servidor. Para parar as varreduras, peça ao agente para cancelar o timer de 30 minutos. O app continua abrindo com o último estado.

## Como acrescentar uma checagem

1. Uma função em `monitor/scan/scan.py` que chama `self.node(...)` ou `self.issue(...)` com uma frase em português.
2. O `id` do balão precisa existir em `monitor/dashboard/src/lib/maps.ts`.
3. Um teste em `monitor/scan/tests/test_scan.py` com banco ou HTTP falso. Rodar com `python3 -m unittest discover -s monitor/scan/tests`.

O repositório é público, então o `state.json` do branch de dados também é público (o mesmo tipo de informação que já está na documentação). O app em si abre só para você. Não há token.
