# Feature Specification: Frontend Web — Sistema de Abertura e Acompanhamento de Chamados de Suporte de TI

**Feature Branch**: `002-frontend-chamados-ti`  
**Created**: 2026-12-08  
**Status**: Draft  
**Protótipo Figma**: [Sistema de Chamados de TI (node-id 3-383)](https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-383&t=Lcn19VZ43nBFpH5i-1)  
**Spec de Referência (Backend Preservado)**: [specs/001-chamados-suporte-ti/spec.md](../001-chamados-suporte-ti/spec.md)  
**Input**: User description: "Especifique o frontend web da aplicação de Abertura e Acompanhamento de Chamados de Suporte de TI, preservando as specs existentes do backend. Tecnologia: Angular (standalone components, Router, Reactive Forms, HttpClient)."

## Visão Geral e Alinhamento com o Protótipo e Backend

Esta especificação define a aplicação web frontend para abertura, triagem, atendimento, acompanhamento, administração e análise gerencial de chamados de suporte de TI, consumindo integralmente a API REST existente sob `/api/*` e preservando sem alterações todas as especificações do backend em `specs/001-chamados-suporte-ti/`.

A organização visual e navegação seguem as 5 telas do protótipo no Figma:
1. **Tela 1 — Login (`node 3:9`)**: acesso institucional com identificador (e-mail ou matrícula) e senha.
2. **Tela 2 — Meus Chamados (`node 3:58`)**: listagem filtrável do solicitante, barra lateral com atalho de abertura e contador de notificações não lidas.
3. **Tela 3 — Abrir Chamado & Confirmar Solução (`node 3:190`)**: abertura de solicitação e avaliação da solução entregue (confirmar ou reabrir com motivo), além do acompanhamento detalhado, histórico e anexos.
4. **Tela 4 — Fila de Atendimento (`node 3:244`)**: operação de `TECNICO` e `ATENDENTE` (fila pendente priorizada, abertura no balcão em nome de solicitante, classificação/encaminhamento, edição enquanto `ABERTO`, assunção de chamado e registro de diagnóstico/solução).
5. **Tela 5 — Painel Admin & Relatórios (`node 3:335`)**: indicadores gerenciais (KPIs, distribuições e exportação PDF/CSV) e gestão de categorias, equipes e usuários, incluindo proteção visual e tratamento de conflito (`409`) para categorias com chamados vinculados.

---

## User Scenarios & Testing *(mandatory)*

As jornadas abaixo consolidam todo o escopo funcional do frontend em **5 histórias de usuário** independentemente testáveis e ordenadas por prioridade de entrega (`P1` = acesso seguro e fluxo essencial do solicitante; `P2` = operação de balcão do atendente e fila/solução do técnico; `P3` = governança administrativa e relatórios gerenciais).

---

### User Story 1 - Autenticação JWT em Memória, Sessão e Controle de Acesso por Papel (Priority: P1)

**Como** usuário do sistema (`SOLICITANTE`, `TECNICO`, `ATENDENTE` ou `ADMIN`), **quero** autenticar minha conta na tela de login, manter a sessão ativa em memória com navegação direcionada ao meu perfil e encerrá-la via logout **para** acessar com segurança apenas as telas e ações permitidas ao meu papel.

**Why this priority**: É a porta de entrada obrigatória da aplicação; nenhuma tela operacional ou administrativa pode funcionar sem autenticação, armazenamento seguro do token em memória, proteção de rotas e tratamento global de sessão expirada ou acesso proibido.

**Independent Test**: Pode ser testada isoladamente autenticando credenciais de cada papel (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`), verificando que o token JWT permanece apenas na memória da aplicação (ausente em armazenamento persistente do navegador), que o usuário é direcionado à área do seu papel, que rotas de outros papéis são bloqueadas e que o logout ou erro `401` encerra a sessão.

**Critérios de Aceitação Objetivos**:
1. Exibir formulário reativo na Tela 1 (Login) com os campos obrigatórios `login` (e-mail ou matrícula) e `senha` (mascarada), desabilitando o envio quando inválido e mostrando mensagens de erro por campo após interação/submissão.
2. Durante a submissão ao endpoint `POST /api/auth/login`, exibir estado de carregamento no botão ("Entrar") e bloquear cliques duplicados até a resposta.
3. Armazenar o `accessToken` JWT e os dados da sessão autenticada (`usuarioId`, `nome`, `email`, `matricula`, `papel`) **exclusivamente em memória** (nunca em `localStorage`, `sessionStorage` ou cookies acessíveis por script).
4. Após login bem-sucedido, redirecionar automaticamente para a rota inicial correspondente ao papel (`SOLICITANTE` → Meus Chamados; `TECNICO` → Fila de Atendimento; `ATENDENTE` → Fila de Atendimento / Balcão; `ADMIN` → Painel Admin & Relatórios) e exibir no cabeçalho o identificador de perfil e a ação "Sair".
5. Proteger todas as rotas privadas com guardas de autenticação e de papel: usuários não autenticados são redirecionados para `/login`; usuários autenticados que acessarem rota de outro papel visualizam estado explícito de acesso negado (`403`) com botão de retorno à sua página inicial.
6. Interceptar globalmente respostas HTTP `401 Unauthorized`: em requisições autenticadas, limpar a sessão em memória e redirecionar para `/login` informando que a sessão expirou ou foi invalidada; na tela de login, exibir a mensagem segura retornada pela API (credenciais inválidas ou usuário desativado).
7. Ao acionar "Sair" (logout), limpar imediatamente o token e os dados da sessão em memória, cancelar notificações/consultas pendentes na interface e redirecionar para `/login`.

**Acceptance Scenarios**:

1. **Given** usuário ativo na tela `/login` com e-mail ou matrícula e senha válidos para o papel `SOLICITANTE`, **When** preenche os campos e aciona "Entrar", **Then** a aplicação exibe carregamento, autentica via API, mantém o JWT somente em memória e navega para a visão `Meus Chamados` exibindo "Perfil: Solicitante | Sair" no topo.
2. **Given** usuário na tela `/login` que envia credenciais inválidas ou pertence a conta desativada, **When** a API responde HTTP `401`, **Then** a aplicação permanece em `/login`, habilita o formulário novamente e exibe mensagem clara de falha de autenticação sem armazenar token.
3. **Given** usuário autenticado como `SOLICITANTE`, **When** tenta acessar diretamente a URL do painel administrativo (`/admin`), **Then** o controle de acesso de rota bloqueia o carregamento dos dados administrativos e exibe feedback de acesso não autorizado (`403`) com ação para voltar à área do solicitante.
4. **Given** usuário autenticado com sessão ativa cujo token expira ou torna-se inválido durante uma requisição à API, **When** o backend retorna HTTP `401`, **Then** a sessão em memória é descartada imediatamente e o usuário é redirecionado para `/login` com aviso de sessão expirada.
5. **Given** usuário autenticado em qualquer tela do sistema, **When** aciona "Sair", **Then** todos os dados de sessão e JWT em memória são removidos e a tela `/login` é apresentada sem possibilidade de retorno via histórico para rotas protegidas.

---

### User Story 2 - Portal do Solicitante: Abertura, Acompanhamento, Notificações e Confirmação/Reabertura (Priority: P1)

**Como** `SOLICITANTE`, **quero** abrir chamados com anexos, filtrar e acompanhar meus chamados com histórico completo, gerenciar notificações e confirmar a solução ou reabrir o chamado com motivo **para** resolver meus problemas de TI com total visibilidade do atendimento.

**Why this priority**: Entrega o fluxo de ponta a ponta do usuário final (abertura, acompanhamento, confirmação ou reabertura), representando o núcleo de valor de negócio percebido pelo solicitante.

**Independent Test**: Pode ser testada isoladamente com um usuário `SOLICITANTE` autenticado abrindo um chamado com anexo opcional, filtrando a listagem, consultando detalhe/histórico, lendo notificações e executando tanto a confirmação (`CONCLUIDO`) quanto a reabertura (`REABERTO`) sobre chamados em `AGUARDANDO_CONFIRMACAO`.

**Critérios de Aceitação Objetivos**:
1. Na visão **Meus Chamados** (`GET /api/chamados`), exibir barra de filtros por termo/protocolo, `status` (`ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`), `prioridade` (`BAIXA`, `MEDIA`, `ALTA`), tabela paginada (`page`, `size = 20`) com colunas Protocolo, Título, Categoria, Prioridade, Status e Ações contextuais, além de estados distintos de carregamento, lista vazia (quando não há chamados ou nenhum resultado corresponde aos filtros) e erro.
2. No formulário **Abrir Novo Chamado** (`POST /api/chamados`), carregar apenas categorias ativas (`GET /api/categorias?apenasAtivas=true`) e validar em tempo real: `titulo` obrigatório (máx. 150 caracteres), `categoriaId` obrigatório, `setor` obrigatório (máx. 100 caracteres), `prioridade` obrigatória (`BAIXA`, `MEDIA`, `ALTA`), `equipamento` opcional (máx. 120 caracteres), `descricao` obrigatória e anexos opcionais (`PNG`, `JPG`, `JPEG`, `PDF`, `TXT`, até 5 MB por arquivo via `POST /api/chamados/{id}/anexos`).
3. Após criar o chamado com sucesso, exibir o protocolo gerado, atualizar a listagem e disponibilizar navegação imediata para o detalhe do chamado; caso algum anexo opcional falhe na etapa de envio (`400` ou `409`), informar claramente o arquivo recusado preservando o chamado criado.
4. Na tela/painel de **Detalhes do Chamado**, exibir todos os campos de `ChamadoDetalheResponse` (protocolo, título, descrição, equipamento, setor, categoria, equipe, prioridade, status, técnico responsável, datas de abertura/encerramento, diagnóstico e solução), a lista de anexos com download autenticado (`GET /api/chamados/{id}/anexos/{anexoId}/download`) e a linha do tempo cronológica de `HistoricoChamado` (`GET /api/chamados/{id}/historico`), tratando `403` e `404` com feedback amigável caso o protocolo/ID não pertença ao usuário ou não exista.
5. Na seção **Notificações** (e indicador numérico na barra lateral), listar notificações via `GET /api/notificacoes` com filtro "Apenas não lidas", paginação, estado vazio, ação individual "Marcar como lida" (`PATCH /api/notificacoes/{id}/lida`), ação em lote "Marcar todas como lidas" (`PATCH /api/notificacoes/marcar-todas-lidas`) e link direto para o chamado correspondente.
6. Exclusivamente quando o chamado estiver com status `AGUARDANDO_CONFIRMACAO`, habilitar as ações de **Confirmar Resolvido** (`PATCH /api/chamados/{id}/confirmar` com observação opcional → `CONCLUIDO`) e **Reabrir Chamado** (`PATCH /api/chamados/{id}/reabrir` exigindo `motivo` obrigatório → `REABERTO`), bloqueando envio sem motivo na reabertura e tratando erros `400`, `403`, `404` e `409` sem perder os dados digitados.

**Acceptance Scenarios**:

1. **Given** solicitante autenticado na tela "Novo Chamado" com categorias ativas carregadas, **When** preenche título, categoria, setor, prioridade, descrição e anexa uma imagem `PNG` de até 5 MB e submete, **Then** o sistema cria o chamado (`201`), envia o anexo, exibe o protocolo gerado com status `ABERTO` e permite visualizar o chamado na lista "Meus Chamados".
2. **Given** solicitante preenchendo "Novo Chamado" que tenta anexar arquivo `.exe` ou arquivo maior que 5 MB ou deixa campos obrigatórios em branco, **When** tenta enviar, **Then** a validação do formulário impede o envio (ou exibe o erro `400` mapeado por campo) indicando objetivamente a correção necessária.
3. **Given** solicitante na lista "Meus Chamados" aplicando filtro por status ou busca textual sem correspondências, **When** a consulta retorna zero itens, **Then** a interface exibe estado de lista vazia informativo com opção para limpar filtros.
4. **Given** solicitante visualizando um chamado no status `AGUARDANDO_CONFIRMACAO`, **When** opta por "Confirmar Resolvido", **Then** o status atualiza para `CONCLUIDO`, registra a data de encerramento, atualiza o histórico e remove os botões de confirmação/reabertura.
5. **Given** solicitante visualizando um chamado no status `AGUARDANDO_CONFIRMACAO`, **When** tenta clicar em "Reabrir Chamado" sem informar motivo, **Then** o formulário bloqueia e sinaliza que o motivo é obrigatório; **When** informa o motivo e confirma, **Then** o chamado passa para `REABERTO` e o técnico anterior deixa de estar vinculado.

---

### User Story 3 - Operação de Balcão do Atendente: Abertura para Terceiro, Triagem/Encaminhamento e Edição enquanto ABERTO (Priority: P2)

**Como** `ATENDENTE`, **quero** registrar chamados em nome de um solicitante, classificar e encaminhar chamados para equipes e editar dados de chamados ainda `ABERTO` **para** atender pedidos recebidos por telefone ou balcão e manter a triagem organizada antes da assunção técnica.

**Why this priority**: Viabiliza o atendimento assistido de balcão e a triagem correta das demandas antes de entrarem na execução dos técnicos, desbloqueando fluxos corporativos reais.

**Independent Test**: Pode ser testada isoladamente autenticando como `ATENDENTE`, localizando um solicitante ativo, registrando um chamado em nome dele, editando os campos enquanto o status for `ABERTO`, encaminhando para outra categoria/equipe/prioridade e verificando o bloqueio de edição/encaminhamento após mudança de status.

**Critérios de Aceitação Objetivos**:
1. Na visão **Abrir no Balcão**, permitir pesquisar solicitantes ativos por nome ou matrícula (`GET /api/usuarios?termo=...&ativo=true`) com indicador de carregamento, lista vazia quando nenhum solicitante for encontrado e opção de informar diretamente a matrícula ou selecionar o solicitante encontrado.
2. Validar o formulário de abertura em nome de solicitante (`POST /api/chamados/atendente`) exigindo identificação do solicitante (`solicitanteId` ou `matriculaSolicitante`), `titulo` (máx. 150), `categoriaId` (apenas ativas), `setor` (máx. 100), `prioridade`, `descricao` obrigatória, `equipamento` opcional (máx. 120) e upload opcional de anexo enquanto `ABERTO`.
3. Na listagem operacional e no detalhe do chamado, exibir as ações **Editar Chamado** (`PUT /api/chamados/{id}`) e **Classificar / Encaminhar** (`PATCH /api/chamados/{id}/encaminhar`) **somente** quando o status atual do chamado for `ABERTO`; para qualquer outro status (`EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`), ocultar ou desabilitar visualmente essas ações com indicação do motivo.
4. No fluxo de **Classificar / Encaminhar**, exigir `categoriaId` e `prioridade`, permitir selecionar `equipeId` (opcional — indicando visualmente que, se omitida, o backend usará a equipe padrão da categoria) e `observacao` opcional, exibindo corretamente o erro `409` caso a categoria escolhida não possua equipe vinculada ou o chamado já tenha sido assumido concorrentemente.
5. Tratar erros HTTP `400` (campos inválidos), `403` (papel não autorizado), `404` (solicitante, categoria, equipe ou chamado inexistente) e `409` (solicitante/categoria desativados ou chamado alterado fora de `ABERTO`) preservando o contexto na tela e atualizando os dados do chamado após conflito de status.

**Acceptance Scenarios**:

1. **Given** atendente autenticado na tela "Abrir no Balcão", **When** busca um solicitante ativo por matrícula/nome, seleciona-o, preenche os dados do chamado e submete, **Then** o chamado é criado (`201`) com status `ABERTO` vinculado ao solicitante escolhido e aparece na fila operacional.
2. **Given** atendente visualizando um chamado com status `ABERTO`, **When** edita título/descrição/setor/equipamento/categoria/prioridade e salva (`PUT`), **Then** os dados atualizados são refletidos imediatamente no detalhe e no histórico do chamado.
3. **Given** atendente classificando um chamado `ABERTO`, **When** seleciona nova categoria, prioridade e equipe de destino (com observação opcional) e confirma "Encaminhar", **Then** o chamado permanece `ABERTO` com a equipe/categoria/prioridade atualizadas e registra o encaminhamento no histórico.
4. **Given** atendente com o formulário de edição ou encaminhamento aberto para um chamado que acaba de ser assumido por um técnico (`EM_ATENDIMENTO`), **When** tenta salvar, **Then** a API retorna `409 Conflict`, o frontend exibe a mensagem explicativa de que o chamado não está mais `ABERTO` e recarrega o estado atualizado do chamado bloqueando novas edições.

---

### User Story 4 - Operação Técnica: Fila Priorizada com Filtros, Assunção Concorrente e Registro de Solução (Priority: P2)

**Como** `TECNICO`, **quero** visualizar a fila de chamados abertos e reabertos com filtros, assumir chamados disponíveis e registrar diagnóstico e solução nos meus atendimentos **para** executar o suporte técnico respeitando a prioridade e evitando trabalho duplicado.

**Why this priority**: Conecta a triagem à resolução efetiva dos chamados e garante proteção visual e operacional contra dupla atribuição em ambiente multiusuário.

**Independent Test**: Pode ser testada isoladamente autenticando como `TECNICO`, filtrando a fila (`ABERTO`/`REABERTO` sem técnico), assumindo um chamado (simulando inclusive conflito `409` por concorrência), acessando "Meus Atendimentos" e registrando diagnóstico e solução para movê-lo a `AGUARDANDO_CONFIRMACAO`.

**Critérios de Aceitação Objetivos**:
1. Na visão **Fila de Chamados** (`GET /api/chamados/fila`), exibir chamados `ABERTO` e `REABERTO` sem técnico responsável, ordenados conforme o backend (prioridade `ALTA` > `MEDIA` > `BAIXA` e data de abertura crescente), com filtros por `prioridade`, `categoriaId`, `setor` e `equipeId`, paginação, estado de carregamento e estado de fila vazia.
2. Exibir a ação **Assumir Chamado** (`PATCH /api/chamados/{id}/assumir`) exclusivamente para perfil `TECNICO` em chamados da fila (`ABERTO` ou `REABERTO` sem técnico), desabilitando o botão durante o processamento da requisição.
3. Ao receber resposta `200 OK` na assunção, mover/atualizar o chamado para `EM_ATENDIMENTO`, retirá-lo da fila de pendentes, exibir confirmação ao técnico e disponibilizar o acesso ao atendimento em **Meus Atendimentos** (`GET /api/chamados` filtrado pelo técnico autenticado).
4. Ao receber HTTP `409 Conflict` na assunção (ex.: outro técnico assumiu simultaneamente), exibir alerta com a mensagem retornada pelo backend e atualizar automaticamente a fila para remover ou atualizar o item indisponível.
5. Na visão de atendimento de um chamado `EM_ATENDIMENTO` sob responsabilidade do técnico autenticado, exibir o formulário reativo **Registrar Diagnóstico e Solução** (`PATCH /api/chamados/{id}/solucao`) com `diagnostico` opcional e `solucao` obrigatória (com validação visual antes do envio); após sucesso, atualizar o status para `AGUARDANDO_CONFIRMACAO` e bloquear novo registro de solução nesse estado, tratando também `400`, `403`, `404` e `409`.

**Acceptance Scenarios**:

1. **Given** técnico autenticado na tela "Fila de Chamados" aplicando filtro por prioridade `ALTA` ou equipe, **When** existem chamados pendentes correspondentes, **Then** a tabela exibe apenas os itens compatíveis ordenados por prioridade e data de abertura; se não houver itens, exibe estado de fila vazia.
2. **Given** técnico visualizando um chamado `ABERTO` ou `REABERTO` na fila, **When** clica em "Assumir Chamado", **Then** o chamado passa para `EM_ATENDIMENTO` vinculado a esse técnico, sai da fila pendente e aparece em "Meus Atendimentos".
3. **Given** dois técnicos visualizando o mesmo chamado pendente na fila, **When** o segundo técnico clica em "Assumir Chamado" após o primeiro já tê-lo assumido, **Then** o backend retorna `409`, a interface exibe a mensagem informando que o chamado já foi assumido e atualiza a fila automaticamente.
4. **Given** técnico responsável visualizando seu chamado em `EM_ATENDIMENTO`, **When** preenche apenas o diagnóstico deixando a solução em branco e tenta enviar, **Then** o formulário indica que a descrição da solução é obrigatória; **When** preenche a solução e envia, **Then** o status altera para `AGUARDANDO_CONFIRMACAO` e dispara a notificação ao solicitante.

---

### User Story 5 - Painel Administrativo e Relatórios Gerenciais: CRUDs, Proteção 409 em Categorias e Exportação (Priority: P3)

**Como** `ADMIN`, **quero** gerenciar usuários, equipes e categorias (com proteção contra exclusão de categorias vinculadas) e consultar/exportar indicadores gerenciais **para** manter a estrutura de atendimento atualizada e acompanhar o desempenho do suporte de TI.

**Why this priority**: Garante a governança contínua dos cadastros mestres e a visão gerencial de indicadores sem impactar a execução imediata do fluxo de chamados do MVP.

**Independent Test**: Pode ser testada isoladamente autenticando como `ADMIN`, criando/editando/ativando/desativando um usuário, uma equipe e uma categoria, tentando excluir uma categoria com chamado vinculado (verificando bloqueio visual e resposta `409` com opção de desativação) e consultando/exportando relatórios com filtros.

**Critérios de Aceitação Objetivos**:
1. **Gerenciar Usuários** (`/api/usuarios`): listar com paginação e filtros (`papel`, `termo`, `ativo`), criar (`POST`) com validação reativa (`nome` máx. 120, `matricula` máx. 40, `email` válido máx. 150, `senha` 6–100 caracteres, `papel` obrigatório e campos condicionais por papel: `setor`/`contato` para `SOLICITANTE`, `especialidade`/`equipeId` para `TECNICO`, `ramal` para `ATENDENTE`), editar (`PUT`), ativar/desativar (`PATCH /status`) e tratar `409` (matrícula ou e-mail duplicado), `400` e `404`.
2. **Gerenciar Equipes** (`/api/equipes`): listar todas com indicação de ativa/inativa, criar (`POST`), editar (`PUT`), ativar/desativar (`PATCH /status`) validando `nome` e `setor` obrigatórios (máx. 100 caracteres) e tratando `409` para nome duplicado.
3. **Gerenciar Categorias** (`/api/categorias`): listar todas com equipe padrão vinculada e status (`ativa`), criar (`POST`), editar (`PUT`), ativar/desativar (`PATCH /ativar`, `PATCH /desativar`) e tentar excluir (`DELETE`).
4. **Proteção na Exclusão de Categoria**: exigir confirmação antes de disparar `DELETE /api/categorias/{id}`; ao receber HTTP `409 Conflict` (categoria com chamados vinculados), exibir bloqueio visual/alerta claro com a mensagem da API explicando a preservação do histórico e disponibilizar na própria caixa de diálogo/linha o botão de ação direta **"Desativar Categoria"** (`PATCH /api/categorias/{id}/desativar`), além de impedir visualmente a seleção de categorias inativas em novos chamados.
5. **Relatórios e Indicadores** (`/api/relatorios/indicadores` e `/exportar`): exibir cards de KPI (`totalChamados`, `concluidos`, `pendentes`, `totalReaberturas`, `taxaReaberturaPercentual`, `tempoMedioAtendimentoMinutos`), breakdowns por status, prioridade, categoria e equipe, filtros por período (`dataInicio`, `dataFim`), `categoriaId`, `prioridade`, `setor` e `equipeId` com validação de formulário impedindo `dataInicio > dataFim` (e tratando `400` se retornado), estado de carregamento, estado vazio quando `totalChamados === 0` e botões funcionais para download de relatório em `PDF` e `CSV`.

**Acceptance Scenarios**:

1. **Given** administrador na tela "Gerenciar Categorias" selecionando uma categoria que possui chamados vinculados, **When** solicita a exclusão da categoria e confirma, **Then** a API retorna `409 Conflict`, o sistema exibe alerta visual impedindo a exclusão para preservar o histórico e oferece o botão "Desativar Categoria"; **When** aciona "Desativar Categoria", **Then** a categoria passa a inativa sem apagar histórico de chamados existentes.
2. **Given** administrador na tela "Gerenciar Usuários" tentando cadastrar um usuário com matrícula ou e-mail já existente (ou senha com menos de 6 caracteres), **When** submete o formulário, **Then** erros de formato são bloqueados na validação local e conflitos de unicidade retornados como `409` são exibidos de forma clara sem limpar os demais campos digitados.
3. **Given** administrador na tela "Gerenciar Equipes", **When** cria uma equipe válida ou desativa uma equipe existente, **Then** a lista é atualizada imediatamente refletindo o status atualizado e impedindo que equipes inativas sejam selecionadas para novas categorias.
4. **Given** administrador na tela "Relatórios e Indicadores" definindo `dataInicio` posterior a `dataFim`, **When** tenta aplicar os filtros, **Then** o formulário sinaliza o intervalo de datas inválido antes da chamada (e trata eventual `400` da API).
5. **Given** administrador com filtros válidos aplicados no painel de indicadores, **When** aciona "Exportar PDF" ou "Exportar CSV", **Then** a aplicação exibe feedback de geração, realiza o download autenticado do arquivo correspondente (`relatorio-chamados.pdf` ou `.csv`) e trata falhas sem perder os filtros selecionados.

---

### Edge Cases

- **Recarregamento completo da página (F5 / refresh do navegador)**: como o JWT é mantido exclusivamente em memória por requisito de segurança, um refresh completo limpa o estado de memória e o usuário é redirecionado de forma limpa para `/login` sem exibir telas quebradas ou chamadas sem token disparando múltiplos alertas.
- **Concorrência na fila ou no atendimento**: se um técnico assumir um chamado (`409`) ou um atendente tentar editar/encaminhar um chamado que já mudou de `ABERTO` (`409`), o frontend deve exibir a mensagem de conflito do servidor e recarregar o registro/lista para sincronizar o estado real.
- **Recurso inexistente ou removido (`404`)**: ao acessar URL direta `/chamados/:id` ou `/chamados/protocolo/:protocolo` inexistente, a página exibe estado dedicado de "Chamado não encontrado" com ação para retornar à listagem do perfil.
- **Acesso cruzado por URL (`403`)**: quando um `SOLICITANTE` tenta abrir a URL de um chamado de outro usuário ou qualquer perfil tenta acessar URL administrativa/operacional sem permissão, a interface exibe aviso de acesso negado sem vazar informações parciais em cache.
- **Upload de anexo com falha parcial**: se a criação do chamado (`POST /api/chamados`) tiver sucesso (`201`) e o upload do anexo (`POST /api/chamados/{id}/anexos`) falhar por tamanho > 5 MB ou extensão inválida (`400`), o usuário é informado de que o chamado foi aberto com seu protocolo, podendo reenviar anexo válido na tela de detalhes.
- **Erros de validação `400` com `fieldErrors`**: quando o backend retornar `ApiErrorResponse` contendo lista `fieldErrors`, o frontend mapeia cada erro ao controle correspondente no formulário reativo além de exibir um resumo acessível quando houver erro global sem campo específico.
- **Categoria desativada em chamados históricos**: chamados antigos ligados a uma categoria hoje desativada devem continuar exibindo normalmente o nome da categoria nos detalhes e filtros de consulta, enquanto formulários de abertura/encaminhamento exibem apenas categorias ativas.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (Autenticação e Sessão em Memória)**: O sistema DEVE autenticar usuários via `POST /api/auth/login` com `login` (e-mail ou matrícula) e `senha`, armazenando o JWT e o perfil autenticado (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`) exclusivamente em memória e suportando logout imediato.
- **FR-002 (Autorização e Navegação por Papel)**: O sistema DEVE restringir menus, botões de ação e rotas de acordo com o papel do usuário autenticado, redirecionando cada papel para sua tela principal após o login e bloqueando acessos não autorizados.
- **FR-003 (Estados Universais de Interface)**: Todas as telas de listagem, detalhe, painel de indicadores e formulários DEVEM apresentar estados explícitos de **carregamento** (bloqueando envios duplicados), **lista vazia** (com ação sugerida ou limpeza de filtros) e **erro recuperável**.
- **FR-004 (Validação Reativa de Formulários)**: Todos os formulários DEVEM validar obrigatoriedade, formatos (e-mail, tamanho mínimo de senha, intervalo de datas `dataInicio <= dataFim`, arquivo até 5 MB nas extensões `PNG`, `JPG`, `JPEG`, `PDF`, `TXT`) e limites de caracteres compatíveis com os DTOs do backend antes do envio.
- **FR-005 (Tratamento Padronizado de Erros HTTP)**: O cliente HTTP global e as telas DEVEM tratar `ApiErrorResponse` para os códigos `400` (erros de validação e `fieldErrors`), `401` (sessão expirada/credenciais inválidas), `403` (operação ou recurso não permitido), `404` (recurso não encontrado) e `409` (conflitos de negócio e concorrência).
- **FR-006 (Fluxo do Solicitante)**: O frontend DEVE permitir ao `SOLICITANTE` abrir chamados (com anexo opcional), listar e filtrar apenas seus próprios chamados com paginação, visualizar detalhes/anexos/histórico, gerenciar notificações (marcar uma ou todas como lidas) e confirmar (`CONCLUIDO`) ou reabrir com motivo obrigatório (`REABERTO`) chamados em `AGUARDANDO_CONFIRMACAO`.
- **FR-007 (Fluxo do Atendente)**: O frontend DEVE permitir ao `ATENDENTE` pesquisar solicitantes ativos, abrir chamados em nome de um solicitante, editar dados do chamado e classificar/encaminhar para categoria/prioridade/equipe exclusivamente enquanto o status for `ABERTO`.
- **FR-008 (Fluxo do Técnico)**: O frontend DEVE permitir ao `TECNICO` visualizar e filtrar a fila de chamados `ABERTO`/`REABERTO` sem técnico, assumir chamados (`EM_ATENDIMENTO`) com tratamento de conflito `409`, acompanhar seus próprios atendimentos e registrar diagnóstico e solução obrigatória (`AGUARDANDO_CONFIRMACAO`).
- **FR-009 (Administração de Cadastros e Proteção 409)**: O frontend DEVE permitir ao `ADMIN` executar CRUD completo de usuários (com campos específicos por papel e ativação/desativação), equipes e categorias, exibindo bloqueio visual e tratando HTTP `409` na tentativa de excluir categoria com chamados vinculados com oferta direta de desativação.
- **FR-010 (Indicadores e Exportação)**: O frontend DEVE permitir ao `ADMIN` consultar indicadores operacionais consolidados com filtros combinados e exportar o relatório filtrado nos formatos `PDF` e `CSV`.

### Escopo Técnico e Restrições de Implementação

- **Stack Frontend**: Angular (standalone components, Angular Router com lazy loading/guards funcionais, Reactive Forms e `HttpClient` com interceptors funcionais).
- **Contratos Reais de API**: Todas as integrações devem seguir os endpoints reais implementados nos controllers Spring Boot sob o prefixo `/api/*` (`/api/auth`, `/api/chamados`, `/api/chamados/{chamadoId}/anexos`, `/api/notificacoes`, `/api/usuarios`, `/api/equipes`, `/api/categorias`, `/api/relatorios`), preservando os arquivos existentes em `specs/001-chamados-suporte-ti/`.
- **Referência Visual**: Layout, hierarquia de informação, rótulos de menu/ações e fluxos devem refletir as 5 telas do protótipo Figma (`TELA 1` a `TELA 5`).

### Key Entities *(include if feature involves data)*

- **SessaoUsuario**: Representação em memória do usuário autenticado contendo `accessToken`, `expiresIn`, `usuarioId`, `nome`, `email`, `matricula` e `papel` (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`).
- **Chamado (Resumo e Detalhe)**: Registro central com `id`, `protocolo`, `titulo`, `descricao`, `equipamento`, `setor`, `prioridade` (`BAIXA`, `MEDIA`, `ALTA`), `status` (`ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`), datas de abertura/encerramento, `diagnostico`, `solucao`, referências a `solicitante`, `tecnico`, `atendente`, `categoria` e `equipe`.
- **HistoricoChamado**: Item cronológico da linha do tempo com `autorNome`, `dataHora`, `acao`, `statusAnterior`, `statusNovo` e `observacao`.
- **Anexo**: Metadado de arquivo vinculado ao chamado (`id`, `nomeArquivo`, `tipoConteudo`, `tamanhoBytes`, `enviadoPorNome`, `dataEnvio`) com operação de download autenticado.
- **Notificacao**: Aviso de evento com `id`, `chamadoId`, `protocolo`, `mensagem`, `dataEnvio` e sinalizador `lida`.
- **Usuario / Equipe / Categoria**: Entidades administrativas gerenciadas pelo `ADMIN` (com `ativo`/`ativa`, campos específicos por papel de usuário e vínculo opcional `equipeResponsavelId` em categoria).
- **IndicadoresRelatorio**: Agregação gerencial com `totalChamados`, `concluidos`, `pendentes`, `totalReaberturas`, `taxaReaberturaPercentual`, `tempoMedioAtendimentoMinutos` e mapas `porStatus`, `porPrioridade`, `porCategoria` e `porEquipe`.
- **ErroApi (`ApiErrorResponse`)**: Estrutura padrão de erro retornada pelo backend com `timestamp`, `status`, `error`, `message`, `path` e `fieldErrors` (`field`, `message`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário ativo de qualquer um dos 4 papéis consegue autenticar-se e alcançar sua área operacional principal em menos de 10 segundos a partir da tela de login, sem persistência da credencial de sessão em armazenamento permanente do navegador.
- **SC-002**: Um `SOLICITANTE` consegue preencher e enviar um novo chamado completo (com ou sem anexo) em menos de 90 segundos, visualizando imediatamente o protocolo gerado na listagem.
- **SC-003**: 100% das tentativas de envio com campos obrigatórios ausentes, formatos inválidos, intervalo de datas invertido ou anexos fora das regras são sinalizadas na interface antes da submissão ou mapeadas diretamente nos campos a partir do retorno `400`.
- **SC-004**: 100% dos fluxos concorrentes ou com restrição de regra de negócio (`401`, `403`, `404` e `409` — incluindo dupla assunção de chamado na fila, edição/encaminhamento fora de `ABERTO` e exclusão de categoria vinculada) apresentam mensagem compreensível e opção clara de recuperação sem travar a tela ou exigir recarregamento manual.
- **SC-005**: Um `TECNICO` consegue localizar um chamado pendente na fila, assumi-lo e registrar diagnóstico/solução em no máximo 3 interações principais a partir da fila de atendimento.
- **SC-006**: Um `ADMIN` consegue consultar indicadores filtrados e iniciar o download de relatórios em PDF ou CSV em menos de 15 segundos, bem como desativar uma categoria protegida após bloqueio por vínculo em no máximo 2 cliques.

## Assumptions

- O backend Spring Boot existente já expõe todos os endpoints sob `/api/*` e permanece inalterado quanto às suas especificações em `specs/001-chamados-suporte-ti/`.
- Para desenvolvimento local em portas distintas (por exemplo, frontend em `localhost:4200` e backend em `localhost:8080`), será configurado proxy de desenvolvimento no frontend ou política de CORS compatível no ambiente de execução, sem alterar os contratos da API.
- Como o token JWT é armazenado exclusivamente em memória (sem refresh token nem persistência em disco), o recarregamento completo da página exige nova autenticação pelo usuário por decisão explícita de segurança.
- Os textos, rótulos, status (`ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`) e prioridades (`BAIXA`, `MEDIA`, `ALTA`) serão exibidos em português brasileiro alinhados ao protótipo Figma e às mensagens retornadas pelo backend.
- Este documento cobre exclusivamente a especificação funcional e critérios de aceitação do frontend; arquitetura detalhada de componentes, rotas e plano de implementação pertencem à etapa posterior (`/speckit-plan`).
