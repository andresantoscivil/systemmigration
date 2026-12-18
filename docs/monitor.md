# Mapa vivo (Hive)

**Links rápidos (secrets, app ao vivo):** [monitor-clique.md](monitor-clique.md). Progresso do mapa: [monitor-progresso.md](monitor-progresso.md).

App com os mapas de arquitetura do **IGsystem** e do **Content Pipeline**. Cada balão mostra se aquele pedaço está normal e, quando algo estranho aparece no log ou numa checagem, uma frase curta do que aconteceu.

O app fica em [`monitor/dashboard`](../monitor/dashboard). A varredura que alimenta os balões é somente leitura e está em [`monitor/scan`](../monitor/scan).

## O que você vê

- Dois mapas, iguais aos das apresentações: IGsystem e Content Pipeline.
- Anel do balão: verde (normal), amarelo (atenção), vermelho (falha), cinza (sem dado ou parado de propósito).
- O número no canto do balão é quantos problemas estão abertos ali.
- Clique no balão: a frase atual, as últimas 24 h e cada ocorrência (hora em BRT, resumo e um trecho curto do log).
- No topo, **English** / **Português** alterna todo o mapa (interface, ajuda, alertas da varredura e assessor); a escolha fica salva no navegador e, em inglês, a URL vira `/en` (ex.: link direto para o chefe).
- A lista à esquerda junta os problemas dos dois sistemas. "Só problemas" esmaece o que está normal.
- Se a última varredura tiver mais de 40 minutos, aparece a faixa "sem varredura".

Enquanto o app não consegue ler o arquivo ao vivo, ele mostra o levantamento de 17/12 marcado como dados iniciais.

## De onde vêm os dados

Nada é instalado no servidor e nenhuma pasta de produção é alterada.

1. A cada 30 minutos o agente pede uma varredura ao worker que já está no servidor.
2. O worker roda `monitor/scan/scan.py` com o Python embarcado do Content Pipeline (`C:\Hive\content-pipeline\runtime\python\python.exe`). O script só lê: HTTP local, `/ready` dos túneis, processos, bancos SQLite em `?mode=ro` e o trecho novo de cada log.
3. O resultado volta para cá. `merge.py` mantém o histórico completo em memória e grava no branch `cursor/monitor-data-136a`:
   - `monitor/data/state.json` — **público**: cores e horários, sem incidentes nem texto sensível (serve o app anônimo e a janelinha).
   - `monitor/data/state-detail.enc` — detalhe criptografado (AES-GCM) para quem tem acesso completo; chave pessoal `MONITOR_DETAIL_ENCRYPTION_KEY` no app e no agente que roda `merge.py` (compatível com app **Public**).
4. O app lê o JSON público sempre; quem tem **login da equipe** (mesmo em app Public) ou **senha de visitante** (`ADMIN_PASSWORD`, App Secret pessoal) recebe o detalhe completo no servidor via `state-detail.enc`. Visitantes anônimos veem só as cores. Se a leitura falhar, continua no levantamento inicial.

### Chefe (sem conta Grok Build)

1. Nas **Publish Settings** do app, visibilidade **Public**.
2. Cadastre `ADMIN_PASSWORD` e `MONITOR_DETAIL_ENCRYPTION_KEY` como App Secrets **pessoais** (ver [monitor-clique.md](monitor-clique.md)).
3. Link em inglês: **https://spam-checker.apps.grok.bot/en** — na faixa roxa, informe a senha; o navegador guarda um cookie HttpOnly por 7 dias. Botão **Sair (visitante)** no topo encerra a sessão.

Uma vez por hora a varredura também testa a chave do Google (gera um token e descarta) e o saldo da TikHub (`get_user_info`, grátis). Saldo abaixo de US$ 100 fica em atenção.

Os logs do IGsystem não têm horário, então a varredura guarda o tamanho de cada arquivo e lê só o que chegou depois. Se o arquivo encolher (o `RESTART_STACK` apaga os logs), ela lê do início e registra "logs reiniciados".

## O que não entra

- Código dos sistemas, nomes de contas e valores de segredo. O script corta e-mails, tokens e nomes entre colchetes antes de devolver o texto.
- Alertas no celular e qualquer correção automática.

## Janelinha no Windows

No mapa, use **Baixar janelinha** (`/janelinha/hive-janelinha.zip`). No Windows 10 ou 11: extraia a pasta e abra com `Iniciar-HiveMonitor.vbs` na primeira vez (recria `HiveMonitor.lnk` com ícone) ou direto no atalho `HiveMonitor.lnk`. A faixa fica sempre por cima, com **fundo escuro arredondado**; os números de falha/atenção aparecem em destaque (vermelho ou âmbar sobre preto). Ponto verde, amarelo ou vermelho por sistema; passe o mouse no sistema para um resumo rápido; **↗** abre o **mapa vivo** no navegador (`?system=igsystem` ou `content-pipeline`). Ícone próprio na barra de tarefas. O Windows avisa quando um problema abre e repete a cada hora enquanto persistir. Fontes em [`monitor/widget`](../monitor/widget); zip via `monitor/widget/build-zip.sh`.

## Como pausar

Não há tarefa no servidor. Para parar as varreduras, peça ao agente para cancelar o timer de 30 minutos. O app continua abrindo com o último estado.

## Como acrescentar uma checagem

1. Uma função em `monitor/scan/scan.py` que chama `self.node(...)` ou `self.issue(...)` com uma frase em português.
2. O `id` do balão precisa existir em `monitor/dashboard/src/lib/maps.ts`.
3. Um teste em `monitor/scan/tests/test_scan.py` com banco ou HTTP falso. Rodar com `python3 -m unittest discover -s monitor/scan/tests`.

O repositório é público, então o `state.json` do branch de dados também é público (o mesmo tipo de informação que já está na documentação). O app pode ficar em modo **team** (só Alias Media) ou **public** (cores para todos; detalhe com login do time ou senha de visitante).
