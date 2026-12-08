# Feature Specification: Sistema de Abertura e Acompanhamento de Chamados de Suporte de TI

**Feature Branch**: `001-chamados-suporte-ti`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Crie uma API de Abertura e Acompanhamento de Chamados de Suporte de TI baseada em docs/projeto-pratico-1.pdf. Entidades principais: Solicitante, Tecnico, Atendente, Chamado, Categoria, Equipe, HistoricoChamado, Anexo e Notificacao. Estados do chamado: ABERTO, EM_ATENDIMENTO, AGUARDANDO_CONFIRMACAO, REABERTO e CONCLUIDO. Prioridades: BAIXA, MEDIA e ALTA. Regras de negócio: Solicitante abre chamado (gera protocolo único, status ABERTO, grava histórico); Atendente pode abrir chamado em nome de um solicitante, classificar e encaminhar para equipe (enquanto ABERTO); Técnico visualiza fila (ABERTOS/REABERTOS sem técnico), assume chamado (muda para EM_ATENDIMENTO, impede dupla atribuição), registra diagnóstico/solução e envia para confirmação (muda para AGUARDANDO_CONFIRMACAO); Solicitante acompanha seus chamados e confirma resolução (muda para CONCLUIDO) ou informa que não resolveu com motivo (muda para REABERTO e volta à fila); Toda mudança de status grava registro em HistoricoChamado e dispara evento (padrão Observer) gerando uma Notificacao; Administrador gerencia usuários, equipes e categorias (impedir exclusão de categoria com chamados vinculados, permitindo apenas desativação) e consulta indicadores/relatórios; Filtros dinâmicos na consulta de chamados por status, prioridade, setor, categoria, técnico e período de abertura, com paginação; Autenticação JWT e controle de acesso baseado nos papéis: SOLICITANTE, TECNICO, ATENDENTE e ADMIN. Produza as histórias de usuário no formato Como/quero/para com critérios de aceitação e cenários BDD. Não implemente ainda."

## Visão Geral do Problema e da Solução

Em ambientes corporativos, solicitações de suporte técnico (computadores lentos, falhas em impressoras, indisponibilidade de rede ou erros em sistemas) frequentemente chegam de forma verbal ou por mensagens informais, sem registro padronizado. Isso causa perda de pedidos, falta de rastreabilidade, dificuldade de priorização pela equipe de TI e ausência de visibilidade para o funcionário sobre o andamento da solução.

Este sistema centraliza o ciclo de vida completo dos chamados de suporte de TI: abertura direta pelo solicitante ou intermediada pelo atendente de TI, triagem e encaminhamento para equipes responsáveis, fila priorizada para técnicos, registro de diagnóstico e solução, validação ou reabertura pelo solicitante, histórico imutável de movimentações, notificações automáticas orientadas a eventos em cada mudança de status, busca filtrada e paginada, controle de acesso por papel e relatórios gerenciais para o administrador.

> **Referência documental**: Esta especificação deriva e consolida os requisitos de `docs/Projeto_Pratico_1_Iranildo_Nunes.pdf` (histórias H1 a H12, modelo de domínio e fluxos de atividade) e as regras complementares fornecidas para o serviço de chamados.

## User Scenarios & Testing *(mandatory)*

As histórias de usuário abaixo estão organizadas por prioridade de entrega (P1 = ciclo essencial do chamado e segurança; P2 = triagem de balcão, notificações e consulta avançada; P3 = administração e relatórios gerenciais). Todas seguem o formato **Como / quero / para**, com **Critérios de Aceitação** objetivos e **Cenários de Teste (BDD)** no estilo *Given–When–Then*, mantendo rastreabilidade direta com as histórias `H1` a `H12` do documento base.

---

### User Story 1 - Autenticação e Controle de Acesso por Papel (Priority: P1)

**Como** usuário do sistema (`SOLICITANTE`, `TECNICO`, `ATENDENTE` ou `ADMIN`), **quero** autenticar minha identidade com credenciais válidas e ter minhas permissões aplicadas conforme o meu papel **para** garantir que apenas pessoas autorizadas acessem ou modifiquem os recursos do suporte de TI.

**Why this priority**: É pré-requisito fundamental de segurança e auditoria; todas as demais operações dependem da identificação confiável do ator autenticado e da segregação de permissões por papel.

**Independent Test**: Pode ser testada isoladamente autenticando um usuário de cada papel (`SOLICITANTE`, `TECNICO`, `ATENDENTE` e `ADMIN`), verificando a emissão de credencial de sessão válida e confirmando que acessos não autenticados ou incompatíveis com o papel são recusados.

**Critérios de Aceitação**:
- Exigir credenciais válidas (identificador único/e-mail ou matrícula e senha) para autenticar o usuário.
- Emitir credencial de acesso por token com validade definida e vínculo ao papel do usuário (`SOLICITANTE`, `TECNICO`, `ATENDENTE` ou `ADMIN`).
- Recusar acesso a qualquer operação protegida quando o usuário não estiver autenticado ou estiver com credencial expirada/inválida.
- Impedir que um usuário execute operações exclusivas de outro papel (por exemplo, `SOLICITANTE` assumindo chamado ou cadastrando categorias).
- Bloquear acesso de usuários desativados.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Autenticação bem-sucedida**
   - **Given** um usuário ativo cadastrado com papel `SOLICITANTE` e credenciais válidas
   - **When** o usuário informa suas credenciais para autenticação
   - **Then** o sistema valida a identidade e retorna uma credencial de acesso válida associada ao papel `SOLICITANTE`
2. **Cenário 2: Recusa por credenciais inválidas**
   - **Given** um usuário cadastrado no sistema
   - **When** tenta autenticar informando senha incorreta
   - **Then** o sistema recusa a autenticação e informa falha de credenciais sem expor qual campo está incorreto
3. **Cenário 3: Bloqueio por papel sem permissão**
   - **Given** um usuário autenticado com papel `SOLICITANTE`
   - **When** tenta executar uma operação restrita ao papel `ADMIN` (como cadastrar uma nova categoria)
   - **Then** o sistema bloqueia a operação e informa que o usuário não possui permissão para executá-la

---

### User Story 2 - H1: Abrir Chamado (Solicitante) (Priority: P1)

**Como** solicitante, **quero** registrar um chamado descrevendo o problema do meu equipamento **para** receber suporte técnico e acompanhar a solução.

**Why this priority**: É o ponto de entrada principal do valor de negócio do sistema; sem a abertura padronizada de chamados, nenhum fluxo de atendimento existe.

**Independent Test**: Pode ser testada isoladamente com um solicitante autenticado e uma categoria ativa cadastrada, verificando a criação do chamado com protocolo único, status `ABERTO`, histórico inicial, notificação à equipe e eventual anexo vinculado.

**Critérios de Aceitação**:
- Exigir título/resumo, categoria ativa, descrição detalhada do problema, prioridade (`BAIXA`, `MEDIA` ou `ALTA`) e local/setor do solicitante (permitindo também informar o equipamento afetado).
- Gerar número de protocolo único, registrar data/hora de abertura e definir status inicial como `ABERTO`.
- Registrar automaticamente o primeiro evento em `HistoricoChamado` com ação de abertura, data/hora e responsável.
- Disparar evento de mudança de status gerando notificação automática para a equipe de TI responsável.
- Permitir anexar imagem ou arquivo comprobatório (`Anexo`) ao chamado, respeitando formatos e tamanho permitidos.
- Impedir abertura com categoria inexistente ou desativada, ou com campos obrigatórios ausentes.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Registrar chamado com sucesso**
   - **Given** um solicitante autenticado e uma categoria ativa selecionada
   - **When** preenche os campos obrigatórios (título, categoria, descrição, prioridade e local/setor) e envia a solicitação
   - **Then** o sistema cria o chamado com status `ABERTO`, gera um protocolo único, grava o registro inicial no histórico e dispara notificação para a equipe de TI
2. **Cenário 2: Impedir envio incompleto**
   - **Given** um solicitante autenticado preenchendo um novo chamado sem informar a categoria ou a descrição
   - **When** tenta enviar o chamado
   - **Then** o sistema não registra o chamado e informa os campos obrigatórios pendentes
3. **Cenário 3: Abrir chamado com anexo válido**
   - **Given** um solicitante autenticado com chamado válido criado ou em abertura
   - **When** anexa uma imagem de evidência dentro dos limites permitidos
   - **Then** o sistema vincula o anexo ao chamado registrando nome do arquivo e data/hora de envio

---

### User Story 3 - H2: Acompanhar Chamado (Solicitante) (Priority: P1)

**Como** solicitante, **quero** consultar o andamento do meu chamado **para** saber se ele já foi atendido ou se preciso fornecer mais informações.

**Why this priority**: Garante a transparência e elimina a necessidade de cobranças informais; complementa diretamente a abertura do chamado no MVP.

**Independent Test**: Pode ser testada com dois solicitantes distintos e chamados em diferentes estados, validando que cada solicitante visualiza integralmente seus próprios chamados (com histórico e anexos) e é impedido de acessar chamados de terceiros.

**Critérios de Aceitação**:
- Exibir somente chamados vinculados ao solicitante autenticado.
- Mostrar protocolo, título, descrição, categoria, prioridade, equipamento/setor, técnico responsável (quando atribuído), status atual, anexos e linha do tempo completa de `HistoricoChamado`.
- Refletir imediatamente na consulta qualquer atualização de status, atribuição ou observação registrada.
- Bloquear o acesso direto por protocolo ou identificador a chamados pertencentes a outro solicitante.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Consultar andamento do próprio chamado**
   - **Given** um solicitante autenticado com chamado em status `EM_ATENDIMENTO`
   - **When** acessa seus chamados e seleciona o protocolo correspondente
   - **Then** o sistema exibe os dados do chamado, o status atual, o técnico responsável e todas as movimentações registradas no histórico em ordem cronológica
2. **Cenário 2: Impedir acesso a chamado de outro usuário**
   - **Given** um chamado pertencente a outro solicitante
   - **When** o solicitante autenticado tenta consultar esse protocolo diretamente
   - **Then** o sistema bloqueia a consulta e informa que o chamado não está disponível ou que o acesso não é permitido

---

### User Story 4 - H4: Visualizar Fila de Chamados (Técnico de TI) (Priority: P1)

**Como** técnico de TI, **quero** visualizar os chamados pendentes **para** organizar os atendimentos conforme prioridade e data de abertura.

**Why this priority**: É a base operacional da equipe técnica para identificar demandas aguardando atendimento e priorizar incidentes críticos.

**Independent Test**: Pode ser testada cadastrando chamados em todos os cinco estados e diferentes prioridades/datas, verificando que a fila retorna exclusivamente `ABERTO` e `REABERTO` sem técnico responsável, na ordenação esperada.

**Critérios de Aceitação**:
- Exibir exclusivamente chamados com status `ABERTO` ou `REABERTO` que ainda não possuam técnico responsável atribuído.
- Permitir filtrar a fila por prioridade, categoria, setor e equipe.
- Ordenar os resultados por prioridade decrescente (`ALTA` → `MEDIA` → `BAIXA`) e, como critério de desempate, por data/hora de abertura mais antiga primeiro (do mais antigo para o mais recente dentro da mesma prioridade).
- Apresentar retorno vazio claro e estruturado quando não houver chamados pendentes na fila.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Visualizar fila ordenada por prioridade e antiguidade**
   - **Given** um técnico autenticado e chamados pendentes sem responsável com prioridades `BAIXA`, `MEDIA` e `ALTA` nos status `ABERTO` e `REABERTO`
   - **When** o técnico acessa a fila de atendimento
   - **Then** o sistema lista apenas os chamados disponíveis sem técnico, ordenados com os de prioridade `ALTA` primeiro e, dentro da mesma prioridade, dos mais antigos para os mais recentes
2. **Cenário 2: Fila sem chamados pendentes**
   - **Given** que não existem chamados em status `ABERTO` ou `REABERTO` sem técnico responsável
   - **When** o técnico acessa a fila de atendimento
   - **Then** o sistema retorna uma lista vazia indicando que não há chamados pendentes no momento

---

### User Story 5 - H5: Assumir Chamado (Técnico de TI) (Priority: P1)

**Como** técnico de TI, **quero** assumir um chamado disponível **para** registrar que sou responsável pelo atendimento.

**Why this priority**: Impede trabalho duplicado e garante responsabilização clara no atendimento técnico.

**Independent Test**: Pode ser testada com um chamado disponível e dois técnicos tentando assumi-lo, verificando transição para `EM_ATENDIMENTO`, registro de histórico, geração de notificação ao solicitante e bloqueio seguro contra dupla atribuição.

**Critérios de Aceitação**:
- Permitir assumir somente chamados em status `ABERTO` ou `REABERTO` que estejam sem técnico responsável.
- Associar o técnico autenticado como responsável, alterar o status para `EM_ATENDIMENTO` e registrar data/hora da atribuição.
- Gravar movimentação correspondente em `HistoricoChamado`.
- Disparar evento de mudança de status gerando notificação ao solicitante informando que o chamado entrou em atendimento e quem é o técnico responsável.
- Impedir que dois técnicos assumam o mesmo chamado (inclusive em tentativas simultâneas), recusando a segunda tentativa e informando que o chamado já possui responsável.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Assumir chamado disponível com sucesso**
   - **Given** um chamado em status `ABERTO` (ou `REABERTO`) sem técnico responsável e um técnico autenticado
   - **When** o técnico executa a ação de assumir o chamado
   - **Then** o chamado passa para `EM_ATENDIMENTO`, o técnico é registrado como responsável, a movimentação é gravada no histórico e uma notificação é gerada para o solicitante
2. **Cenário 2: Impedir dupla atribuição**
   - **Given** um chamado já assumido por outro técnico (em status `EM_ATENDIMENTO`)
   - **When** um segundo técnico tenta assumir o mesmo chamado
   - **Then** o sistema recusa a operação, mantém o primeiro técnico como responsável e informa que o chamado já está atribuído

---

### User Story 6 - H6: Registrar Solução e Enviar para Confirmação (Técnico de TI) (Priority: P1)

**Como** técnico de TI, **quero** registrar o diagnóstico e os procedimentos realizados **para** manter o histórico do atendimento e solicitar a confirmação do solicitante.

**Why this priority**: Formaliza a entrega técnica e transfere de forma controlada a validação para quem reportou o problema.

**Independent Test**: Pode ser testada com um chamado em `EM_ATENDIMENTO` atribuído ao técnico autenticado, validando obrigatoriedade do texto de diagnóstico/solução, mudança para `AGUARDANDO_CONFIRMACAO`, histórico e notificação ao solicitante.

**Critérios de Aceitação**:
- Permitir o registro apenas para chamados em status `EM_ATENDIMENTO` e exclusivamente pelo técnico responsável pelo chamado.
- Exigir descrição obrigatória da solução/procedimento aplicado (permitindo registrar também o diagnóstico técnico) antes de enviar para confirmação.
- Registrar diagnóstico, procedimento, técnico responsável e data/hora em `HistoricoChamado`.
- Alterar o status do chamado para `AGUARDANDO_CONFIRMACAO`.
- Disparar evento de mudança de status gerando notificação ao solicitante para validar a solução.
- Impedir o envio para confirmação quando a descrição da solução estiver vazia ou em branco.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Registrar diagnóstico e solução com sucesso**
   - **Given** um chamado em status `EM_ATENDIMENTO` atribuído ao técnico autenticado
   - **When** o técnico informa diagnóstico e solução aplicada e envia para confirmação
   - **Then** o sistema persiste os dados no histórico, altera o status para `AGUARDANDO_CONFIRMACAO` e gera notificação para o solicitante
2. **Cenário 2: Impedir envio sem descrição da solução**
   - **Given** um chamado em status `EM_ATENDIMENTO` atribuído ao técnico autenticado
   - **When** o técnico tenta enviar para confirmação sem preencher a descrição da solução
   - **Then** o sistema recusa a operação, mantém o status `EM_ATENDIMENTO` e informa que a solução é obrigatória
3. **Cenário 3: Impedir registro por técnico não responsável**
   - **Given** um chamado em status `EM_ATENDIMENTO` atribuído ao Técnico A
   - **When** o Técnico B tenta registrar solução nesse chamado
   - **Then** o sistema bloqueia a operação informando que apenas o técnico responsável pode concluir o atendimento

---

### User Story 7 - H3: Confirmar Solução ou Reabrir Chamado (Solicitante) (Priority: P1)

**Como** solicitante, **quero** confirmar se o problema foi resolvido **para** encerrar corretamente o atendimento ou solicitar uma nova análise caso o problema persista.

**Why this priority**: Fecha o ciclo de vida do chamado com validação real de qualidade, garantindo que demandas não resolvidas retornem automaticamente à fila.

**Independent Test**: Pode ser testada com chamados em `AGUARDANDO_CONFIRMACAO` pertencentes ao solicitante autenticado, cobrindo ambos os desfechos (`CONCLUIDO` e `REABERTO` com motivo obrigatório).

**Critérios de Aceitação**:
- Disponibilizar a confirmação/reabertura apenas quando o chamado estiver em status `AGUARDANDO_CONFIRMACAO` e pertencer ao solicitante autenticado.
- Ao confirmar resolução: alterar o status para `CONCLUIDO`, registrar data/hora de encerramento, gravar no histórico e disparar notificação de encerramento.
- Ao informar que não resolveu: exigir justificativa/motivo obrigatório descrevendo o que persiste; alterar status para `REABERTO`; desvincular o técnico responsável para que o chamado retorne à fila de atendimento; gravar o motivo no histórico e disparar notificação à equipe de TI.
- Impedir reabertura sem preenchimento do motivo.
- Impedir nova confirmação ou reabertura após o chamado atingir o status `CONCLUIDO`.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Confirmar resolução e encerrar chamado**
   - **Given** um chamado em status `AGUARDANDO_CONFIRMACAO` pertencente ao solicitante autenticado
   - **When** o solicitante confirma que o problema foi resolvido
   - **Then** o status muda para `CONCLUIDO`, a data/hora de encerramento e a confirmação são gravadas no histórico e uma notificação é gerada
2. **Cenário 2: Informar que o problema não foi resolvido com motivo**
   - **Given** um chamado em status `AGUARDANDO_CONFIRMACAO` pertencente ao solicitante autenticado
   - **When** o solicitante indica que o problema não foi resolvido e informa o motivo detalhado
   - **Then** o status muda para `REABERTO`, o técnico responsável é desvinculado, o chamado retorna à fila de atendimento, o motivo é gravado no histórico e uma notificação é gerada para a equipe de TI
3. **Cenário 3: Impedir reabertura sem informar motivo**
   - **Given** um chamado em status `AGUARDANDO_CONFIRMACAO` pertencente ao solicitante autenticado
   - **When** o solicitante tenta reabrir o chamado sem informar o motivo
   - **Then** o sistema bloqueia a operação, mantém o status `AGUARDANDO_CONFIRMACAO` e solicita a descrição do motivo

---

### User Story 8 - H7: Cadastrar Chamado para Funcionário (Atendente de TI) (Priority: P2)

**Como** atendente de TI, **quero** registrar uma solicitação recebida por telefone ou presencialmente em nome de um funcionário **para** que ela também entre na fila oficial de suporte.

**Why this priority**: Cobre o canal presencial e telefônico do balcão de suporte, evitando que atendimentos fora do autoatendimento fiquem sem registro.

**Independent Test**: Pode ser testada com um atendente autenticado localizando um solicitante válido por matrícula ou nome e criando um chamado vinculado tanto ao solicitante quanto ao atendente registrador.

**Critérios de Aceitação**:
- Permitir localizar o solicitante por matrícula, nome ou identificador único.
- Registrar o chamado em nome do solicitante identificado, vinculando também o atendente que realizou o registro.
- Exigir título, descrição, categoria ativa, prioridade, setor/contato do solicitante.
- Criar o chamado com protocolo único, status `ABERTO`, registro inicial em `HistoricoChamado` (indicando abertura pelo atendente em nome do solicitante) e gerar notificação ao solicitante e à equipe de TI.
- Impedir o cadastro quando o funcionário informado não existir na base de solicitantes.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Cadastrar solicitação no balcão em nome de funcionário**
   - **Given** um atendente autenticado e um funcionário solicitante cadastrado e localizado pela matrícula
   - **When** o atendente preenche os dados obrigatórios do chamado e confirma o cadastro
   - **Then** o chamado é criado com status `ABERTO`, vinculado ao solicitante e ao atendente, com protocolo único exibido, histórico gravado e notificações geradas
2. **Cenário 2: Funcionário não localizado**
   - **Given** uma matrícula inexistente informada pelo atendente
   - **When** o atendente tenta cadastrar o chamado
   - **Then** o sistema recusa o registro e informa que o solicitante não foi encontrado para correção ou cancelamento

---

### User Story 9 - H8: Classificar e Encaminhar Chamado (Atendente de TI) (Priority: P2)

**Como** atendente de TI, **quero** classificar a solicitação e encaminhá-la para a equipe adequada enquanto o chamado estiver aberto **para** agilizar o direcionamento ao suporte especializado.

**Why this priority**: Otimiza a triagem inicial e reduz o tempo de espera até que a equipe correta assuma o atendimento.

**Independent Test**: Pode ser testada com um chamado em `ABERTO`, uma categoria ativa vinculada a uma equipe e outra categoria sem equipe configurada, verificando o encaminhamento registrado e o bloqueio de configuração incompleta.

**Critérios de Aceitação**:
- Permitir classificação (categoria e prioridade) e encaminhamento para uma equipe apenas enquanto o chamado estiver em status `ABERTO`.
- Exigir categoria ativa, prioridade válida (`BAIXA`, `MEDIA` ou `ALTA`) e equipe de destino válida antes de confirmar o encaminhamento.
- Registrar em `HistoricoChamado` o atendente responsável, a data/hora, a classificação definida e a equipe de destino.
- Notificar a equipe de destino sobre o encaminhamento do chamado.
- Impedir o encaminhamento quando a categoria selecionada não possuir equipe vinculada (nem equipe de destino informada) ou quando o chamado não estiver mais em status `ABERTO`.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Classificar e encaminhar para a equipe correta**
   - **Given** um atendente autenticado, um chamado em status `ABERTO` e uma categoria ativa com equipe responsável configurada
   - **When** o atendente define categoria, prioridade e equipe correspondente e confirma o encaminhamento
   - **Then** o chamado é atualizado com a classificação e equipe de destino, fica disponível para a equipe na fila e o encaminhamento é registrado no histórico com notificação gerada
2. **Cenário 2: Impedir encaminhamento quando categoria não possui equipe vinculada**
   - **Given** um chamado em status `ABERTO` e uma categoria sem equipe vinculada e sem equipe informada
   - **When** o atendente tenta encaminhar o chamado
   - **Then** o sistema não conclui o encaminhamento e informa que é necessário configurar ou selecionar uma equipe responsável
3. **Cenário 3: Bloquear encaminhamento após início do atendimento**
   - **Given** um chamado em status `EM_ATENDIMENTO`
   - **When** o atendente tenta reclassificar ou encaminhar o chamado
   - **Then** o sistema bloqueia a operação e informa que alterações de classificação não são permitidas após o início do atendimento

---

### User Story 10 - H9: Atualizar Dados do Chamado (Atendente de TI) (Priority: P2)

**Como** atendente de TI, **quero** complementar os dados de um chamado ainda não iniciado **para** evitar que a equipe técnica receba informações incompletas.

**Why this priority**: Permite corrigir descrições vagas ou complementar contexto antes que o técnico inicie o diagnóstico, preservando rastreabilidade.

**Independent Test**: Pode ser testada editando descrição/setor/equipamento de um chamado `ABERTO` e tentando editar um chamado `EM_ATENDIMENTO`, verificando persistência do histórico e bloqueio após início do atendimento.

**Critérios de Aceitação**:
- Permitir edição de informações complementares (título, descrição, equipamento, setor, categoria, prioridade) apenas enquanto o chamado estiver em status `ABERTO`.
- Registrar cada alteração realizada em `HistoricoChamado`, identificando o atendente, data/hora e resumo do que foi alterado.
- Bloquear a edição de campos restritos após o início do atendimento (`EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO` ou `CONCLUIDO`), orientando a coordenação com o técnico responsável quando aplicável.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Complementar dados de chamado aberto**
   - **Given** um atendente autenticado e um chamado em status `ABERTO`
   - **When** o atendente complementa a descrição ou corrige o equipamento informado e salva
   - **Then** os dados do chamado são atualizados e a alteração fica registrada no histórico
2. **Cenário 2: Bloquear edição após atendimento iniciado**
   - **Given** um chamado em status `EM_ATENDIMENTO`
   - **When** o atendente tenta alterar a categoria ou a descrição do chamado
   - **Then** o sistema bloqueia a alteração e informa que o chamado já está em atendimento

---

### User Story 11 - Consulta Dinâmica de Chamados com Filtros e Paginação (Priority: P2)

**Como** técnico, atendente, administrador ou solicitante (limitado aos seus próprios chamados), **quero** consultar chamados combinando filtros dinâmicos com resultados paginados **para** localizar rapidamente demandas específicas mesmo com grande volume histórico.

**Why this priority**: Garante escalabilidade operacional e agilidade na localização de chamados por múltiplos critérios sem sobrecarregar o usuário.

**Independent Test**: Pode ser testada populando chamados variados em diferentes setores, categorias, técnicos, status, prioridades e datas, combinando múltiplos filtros simultâneos e navegando entre páginas.

**Critérios de Aceitação**:
- Permitir filtragem dinâmica e combinável por: `status`, `prioridade`, `setor`, `categoria`, `tecnico` responsável e período de abertura (`dataInicio` e `dataFim`).
- Permitir também busca por número de protocolo ou termo no título/descrição.
- Retornar os resultados com paginação configurável (número da página, tamanho da página, total de registros, total de páginas) e ordenação.
- Aplicar automaticamente o escopo de segurança do papel: `SOLICITANTE` visualiza apenas seus próprios chamados; `TECNICO`, `ATENDENTE` e `ADMIN` visualizam conforme a abrangência operacional permitida.
- Rejeitar período de abertura inválido (quando `dataInicio` for posterior à `dataFim`).

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Filtrar chamados combinando múltiplos critérios com paginação**
   - **Given** chamados cadastrados com diferentes status, prioridades, setores, categorias, técnicos e datas de abertura
   - **When** um administrador (ou técnico/atendente) consulta chamados filtrando por status `EM_ATENDIMENTO`, prioridade `ALTA`, setor `"Financeiro"` e período válido, solicitando a primeira página (`page=0` na paginação indexada em zero) com limite de 10 itens
   - **Then** o sistema retorna apenas os chamados que atendem simultaneamente a todos os filtros informados, junto com metadados de paginação (página atual, tamanho, total de elementos e total de páginas)
2. **Cenário 2: Restrição de escopo para solicitante na consulta filtrada**
   - **Given** um solicitante autenticado e chamados de múltiplos funcionários no sistema
   - **When** o solicitante aplica filtro por status `ABERTO`
   - **Then** o sistema retorna exclusivamente os chamados abertos pertencentes ao próprio solicitante
3. **Cenário 3: Rejeitar intervalo de datas inválido**
   - **Given** um usuário autenticado consultando chamados
   - **When** informa data inicial de abertura posterior à data final
   - **Then** o sistema recusa a consulta e informa que o período informado é inválido

---

### User Story 12 - Notificações Automáticas de Mudança de Status (Priority: P2)

**Como** solicitante ou membro da equipe de TI, **quero** receber e consultar notificações geradas automaticamente a cada mudança de status dos chamados **para** acompanhar eventos importantes sem depender de verificações manuais constantes.

**Why this priority**: Materializa o mecanismo desacoplado de eventos (padrão Observer) exigido para manter todos os envolvidos informados em tempo hábil.

**Independent Test**: Pode ser testada disparando cada transição de status do chamado (`ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`) e validando a criação automática dos registros em `Notificacao`, a listagem filtrada (lidas/não lidas) e a marcação de leitura pelo destinatário.

**Critérios de Aceitação**:
- Toda mudança de status de um chamado deve disparar um evento de domínio que gere automaticamente uma `Notificacao` contendo mensagem descritiva, referência ao chamado, destinatário, data/hora de envio e indicador `lida = false`.
- Garantir destinatários coerentes por evento:
  - Abertura (`ABERTO`) e Reabertura (`REABERTO`): notificar a equipe de TI / responsáveis pela fila (e o solicitante, quando aberto por atendente).
  - Assunção (`EM_ATENDIMENTO`) e Envio para Confirmação (`AGUARDANDO_CONFIRMACAO`): notificar o solicitante dono do chamado.
  - Confirmação de Resolução (`CONCLUIDO`): notificar o técnico responsável pelo atendimento.
- Permitir ao usuário autenticado listar suas notificações (com filtro opcional por não lidas) e marcar notificações como lidas.
- Impedir que um usuário visualize ou altere o estado de leitura de notificações destinadas a outro usuário.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Geração automática de notificação ao alterar status**
   - **Given** um chamado em status `EM_ATENDIMENTO`
   - **When** o técnico registra a solução e o status muda para `AGUARDANDO_CONFIRMACAO`
   - **Then** o sistema dispara o evento de mudança de status e cria automaticamente uma notificação não lida para o solicitante com o protocolo e o novo status
2. **Cenário 2: Consultar e marcar notificação como lida**
   - **Given** um solicitante autenticado com notificações não lidas
   - **When** consulta suas notificações e marca uma delas como lida
   - **Then** a notificação passa a apresentar `lida = true` e deixa de aparecer no filtro de não lidas
3. **Cenário 3: Isolamento de notificações por usuário**
   - **Given** uma notificação destinada ao Usuário A
   - **When** o Usuário B tenta acessá-la ou marcá-la como lida
   - **Then** o sistema bloqueia a operação

---

### User Story 13 - H10: Gerenciar Usuários e Equipes (Administrador) (Priority: P3)

**Como** administrador, **quero** cadastrar e gerenciar usuários e associá-los a papéis e equipes **para** controlar o acesso ao sistema e organizar a estrutura de atendimento.

**Why this priority**: Permite governança organizacional e manutenção contínua dos perfis e equipes de suporte após a implantação do núcleo operacional.

**Independent Test**: Pode ser testada com um administrador autenticado criando equipes, cadastrando usuários com papéis distintos (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`), validando unicidade de matrícula/e-mail e vinculando técnicos a equipes.

**Critérios de Aceitação**:
- Permitir criar, consultar, editar e desativar equipes (`Equipe`: nome e setor) e usuários (`Solicitante`, `Tecnico`, `Atendente`, `ADMIN`).
- Validar unicidade de matrícula e e-mail (impedindo cadastros duplicados).
- Permitir definir o papel do usuário e, no caso de técnicos, associá-lo a uma equipe de atuação e informar especialidade.
- Registrar alterações administrativas de forma auditável.
- Restringir todas as operações de gestão de usuários e equipes exclusivamente ao papel `ADMIN`.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Cadastrar técnico vinculado a uma equipe**
   - **Given** um administrador autenticado, uma equipe existente e uma matrícula ainda não cadastrada
   - **When** o administrador informa os dados do usuário, define o papel `TECNICO`, informa a especialidade e associa à equipe selecionada
   - **Then** o usuário é criado com sucesso e associado à equipe de atuação
2. **Cenário 2: Impedir cadastro de usuário com matrícula ou e-mail duplicado**
   - **Given** uma matrícula ou e-mail já existente no sistema
   - **When** o administrador tenta cadastrar outro usuário com o mesmo identificador
   - **Then** o sistema recusa o cadastro e informa que o identificador já está em uso

---

### User Story 14 - H11: Gerenciar Categorias e Prioridades (Administrador) (Priority: P3)

**Como** administrador, **quero** configurar categorias e disponibilizar níveis de prioridade **para** padronizar a classificação dos chamados sem perder integridade histórica.

**Why this priority**: Mantém o catálogo de serviços atualizado e protege a integridade dos dados históricos de chamados já registrados.

**Independent Test**: Pode ser testada cadastrando uma categoria, vinculando-a a um chamado, tentando excluí-la (deve falhar) e depois desativando-a (deve preservar histórico e impedir uso em novos chamados).

**Critérios de Aceitação**:
- Permitir cadastrar, listar, editar e desativar/reativar categorias (`Categoria`: nome, equipe responsável padrão e indicador `ativa`).
- Disponibilizar os níveis padronizados de prioridade: `BAIXA`, `MEDIA` e `ALTA`.
- Impedir a exclusão física de qualquer categoria que possua chamados vinculados; nesses casos, permitir apenas a desativação lógica (`ativa = false`).
- Permitir exclusão apenas quando a categoria não possuir nenhum chamado vinculado (ou manter desativação como fluxo padrão seguro).
- Impedir que categorias desativadas sejam selecionadas na abertura ou reclassificação de novos chamados, preservando integralmente sua exibição nos chamados já existentes.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Cadastrar categoria com sucesso**
   - **Given** um administrador autenticado e uma equipe responsável existente
   - **When** informa o nome da categoria e a equipe responsável e salva
   - **Then** a categoria é criada como ativa e fica disponível para novos chamados
2. **Cenário 2: Impedir exclusão de categoria vinculada a chamados**
   - **Given** uma categoria vinculada a pelo menos um chamado existente
   - **When** o administrador tenta excluir essa categoria
   - **Then** o sistema bloqueia a exclusão e informa que a categoria possui chamados vinculados, orientando a desativação
3. **Cenário 3: Desativar categoria em uso preservando histórico**
   - **Given** uma categoria vinculada a chamados existentes
   - **When** o administrador solicita a desativação da categoria
   - **Then** o sistema marca a categoria como inativa (`ativa = false`), mantém íntegro o histórico dos chamados vinculados e impede que ela seja utilizada na abertura de novos chamados

---

### User Story 15 - H12: Emitir Relatórios e Indicadores de Atendimentos (Administrador) (Priority: P3)

**Como** administrador, **quero** consultar indicadores e gerar relatórios de chamados por período, categoria, prioridade e equipe **para** identificar demandas recorrentes e melhorar a eficiência do suporte.

**Why this priority**: Entrega visibilidade gerencial sobre o desempenho da operação de TI, apoiando decisões de capacidade e melhoria contínua.

**Independent Test**: Pode ser testada com um conjunto conhecido de chamados (concluídos, pendentes e reabertos) em diferentes datas, verificando precisão dos cálculos de indicadores e geração dos arquivos exportados em PDF e CSV.

**Critérios de Aceitação**:
- Permitir filtrar indicadores e relatórios por período (`dataInicio` e `dataFim`), categoria, prioridade, setor e equipe.
- Apresentar os indicadores consolidados: total de chamados no período, total de concluídos, total de pendentes (detalhando por status), total/taxa de reaberturas, distribuição por categoria/prioridade/equipe e tempo médio de atendimento (calculado entre abertura e encerramento dos chamados concluídos).
- Permitir exportar o resultado do relatório em formato `PDF` e em formato `CSV`.
- Impedir geração de relatório quando `dataInicio` for posterior à `dataFim`.
- Restringir o acesso aos relatórios e indicadores gerenciais exclusivamente ao papel `ADMIN`.

**Acceptance Scenarios (BDD)**:

1. **Cenário 1: Consultar indicadores e exportar relatório em período válido**
   - **Given** um administrador autenticado e chamados registrados dentro de um intervalo de datas válido
   - **When** o administrador solicita os indicadores/relatório filtrados por período, categoria, prioridade ou equipe
   - **Then** o sistema apresenta os indicadores consolidados (total, concluídos, pendentes e tempo médio de atendimento) com os filtros aplicados e permite a exportação em `PDF` e `CSV`
2. **Cenário 2: Impedir geração de relatório com período inválido**
   - **Given** um administrador autenticado informando data inicial posterior à data final
   - **When** solicita a geração do relatório
   - **Then** o sistema recusa a operação e informa que o intervalo de datas deve ser corrigido

---

### Edge Cases

- **Concorrência na assunção de chamado**: O que acontece quando dois técnicos tentam assumir exatamente o mesmo chamado `ABERTO` ou `REABERTO` no mesmo instante? Apenas um deve obter sucesso (status passa para `EM_ATENDIMENTO`); a segunda requisição deve ser rejeitada com aviso claro de conflito/já assumido, sem sobrescrever o responsável nem duplicar histórico.
- **Transições de estado inválidas**: O que acontece se um ator tentar saltar estados (ex.: ir de `ABERTO` direto para `AGUARDANDO_CONFIRMACAO` ou `CONCLUIDO`, ou tentar reabrir um chamado já `CONCLUIDO`)? O sistema deve rejeitar toda transição que não pertença à máquina de estados oficial.
- **Desativação de categoria ou usuário com histórico ativo**: O que acontece com chamados existentes quando uma categoria é desativada ou um técnico/solicitante é desativado? Os chamados já existentes e seu histórico permanecem íntegros e consultáveis; apenas novos vínculos com registros inativos são bloqueados.
- **Múltiplas reaberturas do mesmo chamado**: Um chamado pode passar por mais de um ciclo `AGUARDANDO_CONFIRMACAO` → `REABERTO` → `EM_ATENDIMENTO` → `AGUARDANDO_CONFIRMACAO` → `CONCLUIDO`? Sim; cada ciclo preserva todos os diagnósticos, motivos de reabertura e técnicos anteriores em `HistoricoChamado`.
- **Anexos inválidos ou acima do limite**: O que acontece ao tentar enviar arquivo vazio, formato não suportado ou acima do tamanho máximo permitido? O sistema deve recusar o anexo com mensagem explicativa sem corromper o chamado.
- **Relatório em período sem chamados**: Quando não houver chamados no intervalo filtrado, o sistema deve retornar totalizadores zerados (e tempo médio de atendimento como zero ou não aplicável) sem erros de divisão por zero.
- **Falha no envio/entrega de notificação**: A geração da `Notificacao` persistida no sistema deve permanecer consistente com a transição de status registrada em `HistoricoChamado`.

## Requirements *(mandatory)*

### Functional Requirements

#### Autenticação e Controle de Acesso
- **FR-001**: O sistema MUST autenticar usuários mediante credenciais válidas e emitir credencial de acesso por token com expiração controlada.
- **FR-002**: O sistema MUST aplicar controle de acesso baseado nos papéis `SOLICITANTE`, `TECNICO`, `ATENDENTE` e `ADMIN`, restringindo cada operação exclusivamente aos papéis autorizados.
- **FR-003**: O sistema MUST impedir que um `SOLICITANTE` acesse, modifique ou confirme chamados pertencentes a outros solicitantes.

#### Ciclo de Vida e Máquina de Estados do Chamado
- **FR-004**: O sistema MUST suportar exclusivamente os cinco estados de chamado: `ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO` e `CONCLUIDO`.
- **FR-005**: O sistema MUST suportar exclusivamente os três níveis de prioridade: `BAIXA`, `MEDIA` e `ALTA`.
- **FR-006**: O sistema MUST permitir que um `SOLICITANTE` abra um chamado informando título, categoria ativa, descrição, prioridade e local/setor (e opcionalmente equipamento), gerando protocolo único, data/hora de abertura e status inicial `ABERTO`.
- **FR-007**: O sistema MUST permitir o envio de anexos (`Anexo`) vinculados a um chamado, armazenando nome do arquivo, tipo, tamanho e data/hora de envio, validando formatos e tamanho máximo permitidos.
- **FR-008**: O sistema MUST permitir que um `ATENDENTE` abra chamados em nome de um `SOLICITANTE` existente (identificado por matrícula, nome ou identificador), registrando ambos no chamado com status `ABERTO`.
- **FR-009**: O sistema MUST permitir que um `ATENDENTE` classifique (categoria ativa e prioridade), encaminhe para uma equipe válida e atualize dados complementares de um chamado exclusivamente enquanto o status for `ABERTO`, bloqueando tais alterações após o início do atendimento.
- **FR-010**: O sistema MUST disponibilizar aos usuários com papel `TECNICO` (e em modo de acompanhamento para `ATENDENTE` e `ADMIN`) a fila de chamados pendentes contendo exclusivamente chamados em status `ABERTO` ou `REABERTO` sem técnico responsável, ordenados por prioridade (`ALTA` > `MEDIA` > `BAIXA`) e data de abertura crescente.
- **FR-011**: O sistema MUST permitir que um `TECNICO` assuma um chamado disponível (`ABERTO` ou `REABERTO` sem técnico), alterando o status para `EM_ATENDIMENTO` e garantindo atomicamente que dois técnicos não possam assumir o mesmo chamado simultaneamente.
- **FR-012**: O sistema MUST permitir que apenas o `TECNICO` responsável por um chamado em `EM_ATENDIMENTO` registre o diagnóstico e a descrição obrigatória da solução/procedimento aplicado, alterando o status para `AGUARDANDO_CONFIRMACAO`.
- **FR-013**: O sistema MUST permitir que apenas o `SOLICITANTE` dono de um chamado em `AGUARDANDO_CONFIRMACAO` confirme a resolução (alterando o status para `CONCLUIDO` e registrando data/hora de encerramento) ou informe que não resolveu mediante justificativa obrigatória (alterando o status para `REABERTO` e removendo o vínculo do técnico responsável para retorno à fila).
- **FR-014**: O sistema MUST rejeitar qualquer transição de status fora do fluxo permitido (`[novo] → ABERTO → EM_ATENDIMENTO → AGUARDANDO_CONFIRMACAO → CONCLUIDO` ou `AGUARDANDO_CONFIRMACAO → REABERTO → EM_ATENDIMENTO`).

#### Histórico, Eventos e Notificações
- **FR-015**: O sistema MUST gravar um registro imutável em `HistoricoChamado` em toda abertura, atualização relevante pelo atendente, encaminhamento e mudança de status, contendo data/hora, ação realizada, observação/detalhes e identificação do usuário responsável.
- **FR-016**: O sistema MUST disparar um evento desacoplado de alteração de estado (padrão publicador/assinante — Observer) em toda mudança de status de um chamado, gerando automaticamente uma `Notificacao` persistida para os destinatários aplicáveis com mensagem, data/hora de envio e estado inicial não lida (`lida = false`).
- **FR-017**: O sistema MUST permitir que cada usuário autenticado consulte suas próprias notificações (com filtro por status de leitura) e marque-as como lidas.

#### Consulta, Filtros Dinâmicos e Paginação
- **FR-018**: O sistema MUST disponibilizar consulta de chamados com filtros dinâmicos e combináveis por `status`, `prioridade`, `setor`, `categoria`, `tecnico` e período de abertura (`dataInicio` e `dataFim`), além de busca por protocolo, com suporte a paginação e ordenação.
- **FR-019**: O sistema MUST validar que `dataInicio` não seja posterior à `dataFim` nas consultas por período e nos relatórios.

#### Administração e Relatórios
- **FR-020**: O sistema MUST permitir exclusivamente ao papel `ADMIN` gerenciar usuários (cadastro, atualização, atribuição de papel, associação de técnico a equipe e ativação/desativação), garantindo unicidade de matrícula e e-mail — ressalvada a consulta somente leitura de solicitantes pelo `ATENDENTE` para atender ao `FR-008`.
- **FR-021**: O sistema MUST permitir exclusivamente ao papel `ADMIN` gerenciar equipes (`Equipe`: cadastro, edição, consulta e desativação).
- **FR-022**: O sistema MUST permitir exclusivamente ao papel `ADMIN` gerenciar categorias (`Categoria`: cadastro, edição, vinculação a equipe responsável e desativação/reativação), impedindo a exclusão de categorias que possuam chamados vinculados e bloqueando o uso de categorias desativadas em novos registros.
- **FR-023**: O sistema MUST permitir exclusivamente ao papel `ADMIN` consultar indicadores operacionais (total de chamados, concluídos, pendentes, reabertos e tempo médio de atendimento) filtrados por período, categoria, prioridade, setor e equipe, bem como exportar o relatório em `PDF` e `CSV`.

### Key Entities *(include if feature involves data)*

- **Solicitante**: Funcionário que solicita suporte técnico. Atributos principais: identificador único, nome, matrícula (única), setor, e-mail (único), status ativo. Relacionamento: abre `0..*` `Chamado`.
- **Tecnico**: Profissional de TI responsável por assumir e resolver chamados. Atributos principais: identificador único, nome, matrícula/e-mail (únicos), especialidade, status ativo. Relacionamentos: integra uma `Equipe`; atende `0..*` `Chamado`.
- **Atendente**: Profissional de balcão/triagem de TI que registra solicitações recebidas por telefone ou presencialmente e encaminha chamados. Atributos principais: identificador único, nome, matrícula (única), e-mail (único), status ativo. Relacionamento: registra/triagem de `0..*` `Chamado`.
- **Administrador (`ADMIN`)**: Perfil de governança responsável por usuários, equipes, categorias e relatórios gerenciais. Atributos principais: identificador único, nome, matrícula/e-mail (únicos), status ativo.
- **Equipe**: Grupo organizacional de atendimento técnico. Atributos principais: identificador único, nome, setor, status ativo. Relacionamentos: possui `0..*` `Tecnico`; recebe `0..*` `Chamado` e pode ser equipe padrão de `0..*` `Categoria`.
- **Categoria**: Classificação padronizada do tipo de problema de TI (ex.: Hardware, Software, Rede, Impressora). Atributos principais: identificador único, nome (único), `ativa` (booleano). Relacionamentos: classifica `0..*` `Chamado`; pode possuir uma `Equipe` responsável padrão.
- **Chamado**: Entidade central que representa a solicitação de suporte. Atributos principais: identificador único, protocolo (único e imutável), título, descrição, equipamento (opcional), setor/local, data/hora de abertura, data/hora de encerramento (quando concluído), diagnóstico/solução registrada, `prioridade` (`BAIXA`, `MEDIA`, `ALTA`), `status` (`ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`). Relacionamentos: pertence a `1` `Solicitante`, `1` `Categoria`, `0..1` `Atendente` (quando aberto por balcão), `0..1` `Equipe`, `0..1` `Tecnico` responsável; possui `1..*` `HistoricoChamado`, `0..*` `Anexo` e gera `0..*` `Notificacao`.
- **HistoricoChamado**: Registro cronológico e imutável de cada movimentação ou alteração do chamado. Atributos principais: identificador único, data/hora, ação realizada, status anterior/novo (quando aplicável), observação (incluindo diagnóstico, solução ou motivo de reabertura) e autor da ação. Relacionamento: pertence a `1` `Chamado`.
- **Anexo**: Evidência ou documento enviado junto ao chamado. Atributos principais: identificador único, nome do arquivo, tipo de arquivo, tamanho, data/hora de envio e referência de armazenamento. Relacionamento: pertence a `1` `Chamado`.
- **Notificacao**: Aviso gerado automaticamente por eventos de mudança de status de um chamado. Atributos principais: identificador único, mensagem, data/hora de envio, `lida` (booleano) e usuário destinatário. Relacionamento: vinculada a `1` `Chamado`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos chamados abertos (pelo solicitante ou pelo atendente) recebem protocolo único, status inicial `ABERTO`, registro inicial de histórico e notificação gerada automaticamente no momento da criação.
- **SC-002**: 100% das transições de status seguem estritamente a máquina de estados definida, gerando exatamente um registro em `HistoricoChamado` e pelo menos uma `Notificacao` correspondente por transição bem-sucedida.
- **SC-003**: Zero ocorrências de dupla atribuição de técnicos a um mesmo chamado, mesmo sob tentativas concorrentes simultâneas de assunção.
- **SC-004**: 100% das tentativas de acesso não autenticado ou fora das permissões do papel (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`) são bloqueadas sem vazamento de dados de outros usuários.
- **SC-005**: 100% das tentativas de exclusão de categorias com chamados vinculados são bloqueadas, preservando a integridade histórica e permitindo apenas a desativação.
- **SC-006**: Usuários conseguem abrir um chamado completo (com categoria, prioridade, descrição e setor) em menos de 2 minutos e localizar qualquer chamado por protocolo ou combinação de filtros em menos de 3 segundos em cenários com até 10.000 chamados registrados.
- **SC-007**: Administradores conseguem gerar indicadores e exportar relatórios completos em `PDF` e `CSV` com 100% de exatidão nos totalizadores (total, concluídos, pendentes e tempo médio de atendimento) em comparação aos registros do período selecionado.

## Assumptions

- **Formato do protocolo**: O protocolo único segue um padrão legível e imutável gerado automaticamente pelo sistema (ex.: `CH-AAAAMMDD-NNNN`), garantindo unicidade global.
- **Reabertura e retorno à fila**: Ao passar de `AGUARDANDO_CONFIRMACAO` para `REABERTO`, o técnico anteriormente atribuído é desvinculado do campo de responsável atual para que o chamado reapareça na fila de chamados disponíveis (`ABERTO`/`REABERTO` sem técnico), mantendo o histórico completo do atendimento anterior em `HistoricoChamado`.
- **Limites padrão para anexos**: Serão aceitos formatos comuns de evidência de suporte (imagens `PNG`, `JPG`, `JPEG` e documentos `PDF`, `TXT`) com limite padrão de até 5 MB por arquivo, salvo ajuste posterior na fase de planejamento.
- **Equipamento no chamado**: O campo `equipamento` (citado na visão geral e no fluxo de H1 do documento base) é tratado como atributo opcional do chamado, permitindo identificação de patrimônio ou dispositivo sem bloquear chamados de sistemas ou rede.
- **Paginação padrão**: Quando o solicitante da consulta não informar parâmetros de paginação, o sistema assume página inicial padrão (primeira página) e tamanho padrão razoável (ex.: 20 itens por página, com limite máximo configurável para proteger o serviço).
- **Abertura sem equipe definida**: Caso a categoria selecionada na abertura pelo solicitante já possua uma equipe padrão configurada, o chamado pode herdar essa equipe automaticamente; caso contrário, o atendente de TI realiza a classificação e o encaminhamento antes do atendimento.
- **Escopo desta especificação**: Esta especificação cobre apenas os requisitos funcionais, entidades de domínio, regras de negócio, histórias de usuário e critérios de aceitação. Decisões tecnológicas, arquitetura de camadas, contratos de endpoints, banco de dados e empacotamento serão definidos na etapa de planejamento (`/speckit-plan`).
