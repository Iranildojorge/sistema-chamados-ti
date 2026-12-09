# Relatório de Implementação — Sistema de Abertura e Acompanhamento de Chamados de Suporte de TI

**Instituição**: Universidade do Estado do Amazonas (UEA) — Licenciatura em Computação  
**Disciplina**: Análise e Projeto de Sistemas  
**Professor**: Prof. Dr. João da Mata  
**Aluno**: Iranildo Jorge Andrade Nunes — **Matrícula**: `1619280046`  
**Repositório (Monorepositório)**: [https://github.com/Iranildojorge/sistema-chamados-ti](https://github.com/Iranildojorge/sistema-chamados-ti) (`backend/` + `frontend/`)  
**Protótipo no Figma**: [Sistema de Chamados de TI (Figma)](https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-82&t=eHAmw4lmDh3ndAJp-1)  
**Especificações Spec Kit**: [specs/001-chamados-suporte-ti/](../specs/001-chamados-suporte-ti/) (Backend) e [specs/002-frontend-chamados-ti/](../specs/002-frontend-chamados-ti/) (Frontend)

---

## Sumário

1. [Descrição Geral do Sistema (Problema e Solução)](#1-descrição-geral-do-sistema-problema-e-solução)
2. [Papéis e Histórias de Usuário (Critérios de Aceitação e Cenários BDD)](#2-papéis-e-histórias-de-usuário-critérios-de-aceitação-e-cenários-bdd)
3. [Requisitos Funcionais e Não Funcionais](#3-requisitos-funcionais-e-não-funcionais)
4. [Modelo de Domínio e Diagramas UML](#4-modelo-de-domínio-e-diagramas-uml)
5. [Lista de Tarefas do Spec Kit Associadas às Funcionalidades](#5-lista-de-tarefas-do-spec-kit-associadas-às-funcionalidades)
6. [Decisões de Projeto, Arquitetura e Protótipo no Figma](#6-decisões-de-projeto-arquitetura-e-protótipo-no-figma)
7. [Padrões de Projeto Utilizados com Trechos Reais do Código](#7-padrões-de-projeto-utilizados-com-trechos-reais-do-código)
8. [Desafios Enfrentados, Soluções Adotadas e Uso/Revisão de Código com IA](#8-desafios-enfrentados-soluções-adotadas-e-usorevisão-de-código-com-ia)
9. [Instruções de Execução (Docker Compose e Ambiente Local)](#9-instruções-de-execução-docker-compose-e-ambiente-local)

---

## 1. Descrição Geral do Sistema (Problema e Solução)

### 1.1 Problema
Em escritórios e ambientes corporativos, funcionários frequentemente enfrentam incidentes de tecnologia da informação — como lentidão em estações de trabalho, falhas em impressoras, indisponibilidade da rede ou erros em sistemas internos. Na ausência de um processo formal, essas demandas são comunicadas de maneira informal (presencialmente, por telefone ou por mensagens particulares), sem protocolo único nem registro centralizado.

Esse cenário gera consequências operacionais diretas:
- Perda ou esquecimento de solicitações;
- Impossibilidade de priorizar incidentes críticos de forma objetiva;
- Risco de retrabalho por **dupla atribuição** (dois técnicos atuando no mesmo pedido simultaneamente);
- Falta de visibilidade para o solicitante sobre o andamento do atendimento;
- Ausência de histórico confiável e de indicadores gerenciais para identificar problemas recorrentes.

### 1.2 Solução Implementada
Para resolver esse problema, foi modelado, projetado e implementado o **Sistema de Abertura e Acompanhamento de Chamados de Suporte de TI em Escritório**, estruturado como uma aplicação web full-stack em **monorepositório** (`backend/` + `frontend/`):

- **Backend (`backend/`)**: API RESTful em **Java 21 LTS** e **Spring Boot 3.5.16**, organizada em camadas bem definidas (`Controller`, `Service`, `Repository`, `Model`, `DTO`, `Event`, `Security`, `Exception`), com:
  - Autenticação stateless via **JWT (`HS256`)** e controle de acesso baseado em papéis (**RBAC**) com Spring Security;
  - Máquina de estados rigorosa para chamados (`ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`);
  - Proteção atômica contra dupla atribuição na fila técnica via **lock pessimista** (`@Lock(LockModeType.PESSIMISTIC_WRITE)`) e controle otimista (`@Version`);
  - Filtros dinâmicos combináveis com paginação diretamente no banco de dados via **JPA `Specification`**;
  - Upload e download seguro de anexos (`PNG`, `JPG`, `JPEG`, `PDF`, `TXT` até 5 MB);
  - Histórico cronológico imutável (`HistoricoChamado`) e geração automática de notificações (`Notificacao`) por meio do padrão **Observer** (`ApplicationEventPublisher` + `@EventListener`);
  - Painel de indicadores operacionais e exportação de relatórios gerenciais em **PDF** (OpenPDF `3.0.5`) e **CSV**;
  - Documentação interativa **Swagger/OpenAPI 3** (`springdoc-openapi 2.10.1`).
- **Frontend (`frontend/`)**: aplicação web em **Angular 22 (Standalone Components)** fiel às 5 telas do protótipo no Figma, utilizando Reactive Forms, **Angular Signals** para manter o token JWT **exclusivamente em memória** (sem `localStorage` ou `sessionStorage`), roteamento lazy-loaded com guards funcionais (`authGuard`, `roleGuard`, `guestGuard`) e interceptors funcionais (`authInterceptor` e `errorInterceptor`).
- **Infraestrutura e Deploy (`docker-compose.yml`)**: orquestração completa com comando único (`docker compose up --build`) integrando **PostgreSQL 16** (`db`), **API Spring Boot** (`backend`) e **Nginx 1.27** (`frontend`) com fallback SPA e proxy reverso `/api/` para `backend:8080`, além de *healthchecks* e volumes persistentes (`pgdata` e `anexos_data`).

De acordo com a classificação de **Bertrand Meyer**, trata-se de um **Sistema B (*Business*)**, pois apoia diretamente uma atividade operacional essencial da organização, contribuindo para a continuidade do trabalho e para a qualidade e rastreabilidade do suporte interno de TI.

---

## 2. Papéis e Histórias de Usuário (Critérios de Aceitação e Cenários BDD)

O sistema contempla **4 papéis de usuário** (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`), cobrindo integralmente as **12 histórias originais (`H1`–`H12`)** do Trabalho Prático 1, expandidas em **15 histórias de domínio/API** em [specs/001-chamados-suporte-ti/spec.md](../specs/001-chamados-suporte-ti/spec.md) e **5 jornadas de interface** em [specs/002-frontend-chamados-ti/spec.md](../specs/002-frontend-chamados-ti/spec.md).

### 2.1 Papéis (Perfis de Usuários)

| Papel | Perfil de Negócio | Responsabilidades Principais no Sistema |
| :--- | :--- | :--- |
| **`SOLICITANTE`** | Funcionário do escritório | Autenticar-se, abrir chamados descrevendo o problema (com anexos opcionais), acompanhar exclusivamente seus próprios chamados e histórico cronológico, gerenciar notificações e confirmar a resolução (`CONCLUIDO`) ou reabrir o chamado com justificativa obrigatória (`REABERTO`). |
| **`TECNICO`** | Técnico de Suporte de TI | Consultar a fila priorizada de chamados pendentes (`ABERTO`/`REABERTO` sem responsável), assumir chamados sem risco de dupla atribuição, acompanhar "Meus Atendimentos", visualizar anexos/histórico e registrar diagnóstico e solução aplicada (`AGUARDANDO_CONFIRMACAO`). |
| **`ATENDENTE`** | Atendente de TI (Balcão/Telefone) | Receber solicitações presenciais ou telefônicas, pesquisar solicitantes ativos e abrir chamados em nome deles, consultar a fila, complementar informações e classificar/encaminhar chamados para equipes técnicas exclusivamente enquanto estiverem `ABERTO`. |
| **`ADMIN`** | Administrador do Sistema | Gerenciar usuários (dos 4 perfis), equipes e categorias (com bloqueio `409 Conflict` na tentativa de excluir categoria vinculada a chamados e opção direta de desativação lógica), além de consultar indicadores operacionais e exportar relatórios gerenciais em `PDF` e `CSV`. |

### 2.2 Histórias de Usuário, Critérios de Aceitação e Cenários BDD (*Given–When–Then*)

#### Papel: Solicitante (`SOLICITANTE`)

##### **H1 / US2 — Abrir Chamado (com Anexo Opcional)**
> **Como** solicitante, **quero** registrar um chamado descrevendo o problema do meu computador/serviço (com categoria, setor, prioridade e anexo opcional), **para** receber suporte técnico com protocolo rastreável e acompanhar a solução.

- **Critérios de Aceitação**:
  - Exigir título (<= 150 caracteres), categoria ativa (`ativa = true`), descrição, prioridade (`BAIXA`, `MEDIA`, `ALTA`) e setor (<= 100 caracteres); equipamento opcional (<= 120 caracteres).
  - Gerar protocolo único e imutável no padrão `CH-AAAAMMDD-NNNN`, registrar `dataAbertura` e status inicial `ABERTO`.
  - Registrar entrada inicial no histórico (`ABERTURA`) e disparar notificação à equipe responsável.
  - Permitir anexar arquivos nos formatos `PNG`, `JPG`, `JPEG`, `PDF` ou `TXT` com tamanho máximo de 5 MB.
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Sucesso)*: **Given** solicitante autenticado e categoria ativa selecionada **When** preenche os campos obrigatórios, anexa um `PNG` <= 5 MB e clica em "Enviar" **Then** o sistema cria o chamado (`201 Created`) com status `ABERTO`, gera protocolo único, persiste o anexo e notifica a equipe.
  - *Cenário 2 (Validação)*: **Given** formulário de abertura sem categoria ou título em branco **When** o solicitante tenta enviar **Then** o sistema impede a criação (`400 Bad Request` com `fieldErrors`) e destaca os campos obrigatórios.

##### **H2 / US3 — Acompanhar Chamado**
> **Como** solicitante, **quero** consultar o andamento, histórico e anexos dos meus chamados, **para** saber se o pedido já foi assumido ou se preciso fornecer mais informações.

- **Critérios de Aceitação**:
  - Exibir exclusivamente chamados vinculados ao `solicitanteId` autenticado.
  - Exibir protocolo, descrição, técnico responsável, equipe, status atual, anexos com download e histórico cronológico de movimentações.
  - Bloquear com `403 Forbidden` qualquer tentativa de consultar chamado pertencente a outro solicitante.
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Consultar andamento)*: **Given** solicitante autenticado com chamado em `EM_ATENDIMENTO` **When** acessa "Meus Chamados" e seleciona o protocolo **Then** o sistema exibe status, técnico responsável, anexos e linha do tempo cronológica.
  - *Cenário 2 (Isolamento de posse)*: **Given** chamado pertencente ao Solicitante A **When** Solicitante B consulta o ID ou protocolo diretamente **Then** o sistema bloqueia a operação retornando `403 Forbidden` sem expor dados do chamado.

##### **H3 / US7 — Confirmar Solução ou Reabrir Chamado**
> **Como** solicitante, **quero** confirmar se o problema foi resolvido ou informar que persiste, **para** encerrar corretamente o atendimento ou devolvê-lo à fila para nova análise.

- **Critérios de Aceitação**:
  - Disponibilizar confirmação/reabertura apenas ao solicitante dono e somente quando o status for `AGUARDANDO_CONFIRMACAO`.
  - Confirmar resolução altera status para `CONCLUIDO`, preenche `dataEncerramento`, grava histórico (`CONFIRMACAO_RESOLUCAO`) e notifica o técnico responsável.
  - Reabrir exige `motivo` obrigatório (`400` se vazio), altera status para `REABERTO`, limpa `tecnico` (`null`) devolvendo o chamado à fila, grava histórico (`REABERTURA`) e notifica o técnico anterior e a equipe.
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Confirmar resolução)*: **Given** chamado do solicitante em `AGUARDANDO_CONFIRMACAO` **When** seleciona "Problema resolvido" **Then** o status muda para `CONCLUIDO`, `dataEncerramento` é registrada e o histórico recebe a confirmação.
  - *Cenário 2 (Reabrir com motivo)*: **Given** chamado em `AGUARDANDO_CONFIRMACAO` **When** informa o motivo e aciona "Reabrir Chamado" **Then** o status muda para `REABERTO`, o técnico responsável é desvinculado e o chamado retorna à fila de atendimento.

---

#### Papel: Técnico de TI (`TECNICO`)

##### **H4 / US4 — Visualizar Fila de Chamados**
> **Como** técnico de TI, **quero** visualizar a fila de chamados pendentes com filtros combináveis, **para** organizar os atendimentos conforme prioridade e ordem de chegada.

- **Critérios de Aceitação**:
  - Listar exclusivamente chamados com status `ABERTO` ou `REABERTO` e `tecnico == null`.
  - Permitir filtros por prioridade, categoria, setor e equipe com paginação (`page=0, size=20`).
  - Ordenar semanticamente no banco por prioridade (`ALTA` > `MEDIA` > `BAIXA`) e, em caso de empate, por `dataAbertura ASC` (mais antigo primeiro).
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Ordenação priorizada)*: **Given** chamados `BAIXA` e `ALTA` disponíveis na fila **When** o técnico consulta `GET /api/chamados/fila` **Then** os chamados `ALTA` aparecem primeiro e ordenados do mais antigo ao mais recente.
  - *Cenário 2 (Fila vazia)*: **Given** nenhum chamado pendente compatível com os filtros **When** o técnico acessa a fila **Then** o sistema retorna página vazia e a interface exibe estado explícito de fila vazia com opção de limpar filtros.

##### **H5 / US5 — Assumir Chamado**
> **Como** técnico de TI, **quero** assumir um chamado disponível na fila, **para** registrar que sou o responsável pelo atendimento sem conflito com outros técnicos.

- **Critérios de Aceitação**:
  - Permitir assumir apenas chamados `ABERTO` ou `REABERTO` sem técnico responsável.
  - Registrar o técnico autenticado, alterar status para `EM_ATENDIMENTO`, gravar histórico (`ASSUNCAO`) e notificar o solicitante.
  - Garantir atomicamente via lock pessimista que dois técnicos não assumam o mesmo chamado simultaneamente, retornando `409 Conflict` ao segundo técnico.
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Assunção válida)*: **Given** chamado `ABERTO` sem responsável **When** o técnico aciona "Assumir Chamado" (`PATCH /api/chamados/{id}/assumir`) **Then** o status passa para `EM_ATENDIMENTO`, o técnico é vinculado e o solicitante é notificado.
  - *Cenário 2 (Proteção contra dupla atribuição)*: **Given** chamado visualizado simultaneamente pelos Técnicos A e B **When** Técnico B tenta assumir após Técnico A já tê-lo assumido **Then** a API recusa com `409 Conflict` informando o responsável atual e o frontend atualiza a fila automaticamente.

##### **H6 / US6 — Registrar Solução Técnica**
> **Como** técnico de TI, **quero** registrar o diagnóstico e os procedimentos de solução aplicados, **para** documentar o atendimento no histórico e submetê-lo à confirmação do solicitante.

- **Critérios de Aceitação**:
  - Restrito ao técnico responsável vinculado ao chamado e somente enquanto `EM_ATENDIMENTO` (`403` para outro técnico; `409` em outro status).
  - Exigir descrição da `solucao` não vazia (`400 Bad Request` se ausente); `diagnostico` opcional.
  - Alterar status para `AGUARDANDO_CONFIRMACAO`, gravar histórico (`REGISTRO_SOLUCAO`) e notificar o solicitante.
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Registro válido)*: **Given** técnico responsável com chamado em `EM_ATENDIMENTO` **When** informa diagnóstico e solução e confirma o envio **Then** o sistema persiste os dados, altera o status para `AGUARDANDO_CONFIRMACAO` e notifica o solicitante.
  - *Cenário 2 (Solução vazia)*: **Given** chamado em `EM_ATENDIMENTO` sem texto no campo solução **When** o técnico tenta finalizar **Then** o sistema bloqueia o envio (`400`) e solicita o preenchimento da solução.

---

#### Papel: Atendente de TI (`ATENDENTE`)

##### **H7 / US8 — Cadastrar Chamado para Funcionário (Balcão / Telefone)**
> **Como** atendente de TI, **quero** registrar um chamado em nome de um funcionário atendido presencialmente ou por telefone, **para** que a solicitação entre oficialmente na fila de suporte.

- **Critérios de Aceitação**:
  - Permitir localizar funcionário por nome ou matrícula (`GET /api/usuarios`), sinalizando e bloqueando solicitantes inativos (`ativo === false`).
  - Exigir `solicitanteId` ou `matriculaSolicitante` válidos (`404` se inexistente; `409` se inativo) e categoria ativa.
  - Criar o chamado em status `ABERTO` vinculando tanto o `solicitante` quanto o `atendente` e apresentando o protocolo gerado.
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Cadastro no balcão)*: **Given** atendente autenticado localizando o solicitante ativo `SOL001` **When** preenche os dados do chamado e confirma **Then** o chamado é criado (`201`) como `ABERTO`, vinculado ao solicitante e ao atendente, exibindo o protocolo gerado.
  - *Cenário 2 (Funcionário não localizado)*: **Given** matrícula inexistente informada no balcão **When** o atendente tenta registrar o chamado **Then** o sistema retorna `404 Not Found` e mantém o formulário aberto para correção.

##### **H8 / US9 — Classificar e Encaminhar Chamado**
> **Como** atendente de TI, **quero** classificar o chamado e encaminhá-lo para a equipe adequada, **para** agilizar a triagem antes do início do atendimento técnico.

- **Critérios de Aceitação**:
  - Permitido exclusivamente enquanto o chamado estiver em status `ABERTO` (`409 Conflict` caso já tenha sido assumido ou concluído).
  - Exigir categoria ativa e prioridade; utilizar a `equipeId` informada ou a equipe padrão da categoria (`409` se nenhuma equipe estiver vinculada).
  - Registrar histórico (`ENCAMINHAMENTO`) e notificar os técnicos ativos da equipe de destino.
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Encaminhamento válido)*: **Given** chamado em `ABERTO` **When** o atendente escolhe categoria ativa, prioridade e equipe de destino e confirma **Then** o chamado é encaminhado, o histórico registra a ação e a equipe é notificada.
  - *Cenário 2 (Categoria sem equipe)*: **Given** categoria sem equipe padrão e nenhuma equipe selecionada **When** o atendente tenta encaminhar **Then** a API retorna `409 Conflict` orientando configurar a equipe responsável.

##### **H9 / US10 — Atualizar Dados do Chamado**
> **Como** atendente de TI, **quero** complementar ou corrigir os dados de um chamado ainda não iniciado, **para** evitar que a equipe técnica receba informações incompletas.

- **Critérios de Aceitação**:
  - Permitir edição de `titulo`, `descricao`, `equipamento`, `setor`, `categoriaId` e `prioridade` somente enquanto o status for `ABERTO`.
  - Registrar movimentação no histórico (`ATUALIZACAO_DADOS`).
  - Bloquear com `409 Conflict` qualquer tentativa de alteração após o atendimento ser iniciado (`EM_ATENDIMENTO` ou posterior).
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Complemento válido)*: **Given** chamado em status `ABERTO` **When** o atendente corrige a descrição e salva (`PUT /api/chamados/{id}`) **Then** os dados são atualizados e a alteração é gravada no histórico.
  - *Cenário 2 (Bloqueio pós-assunção)*: **Given** chamado já em `EM_ATENDIMENTO` **When** o atendente tenta salvar alteração **Then** o sistema bloqueia com `409 Conflict` e a interface recarrega o estado impedindo novas edições.

---

#### Papel: Administrador (`ADMIN`)

##### **H10 / US13 — Gerenciar Usuários e Equipes**
> **Como** administrador, **quero** cadastrar, editar e ativar/desativar usuários e equipes associando-os aos respectivos papéis, **para** controlar o acesso e a estrutura operacional do suporte.

- **Critérios de Aceitação**:
  - Restrito ao papel `ADMIN` (`403` para demais papéis).
  - Validar unicidade de `matricula` e `email` para usuários e `nome` para equipes (`409 Conflict` em duplicidade).
  - Aplicar campos condicionais por papel (`setor`/`contato` para `SOLICITANTE`; `especialidade` + `equipeId` ativa para `TECNICO`; `ramal` para `ATENDENTE`) e armazenar senhas exclusivamente com hash **BCrypt**.
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Cadastrar técnico)*: **Given** administrador autenticado e matrícula inédita **When** informa nome, matrícula, e-mail, senha, papel `TECNICO`, especialidade e equipe ativa **Then** o usuário é criado (`201`) e associado à equipe.
  - *Cenário 2 (Impedir duplicidade)*: **Given** matrícula ou e-mail já cadastrados **When** o administrador submete o formulário **Then** o sistema recusa com `409 Conflict` preservando os campos preenchidos para correção.

##### **H11 / US14 — Gerenciar Categorias e Proteção de Histórico**
> **Como** administrador, **quero** cadastrar, editar, ativar/desativar e excluir categorias sem comprometer chamados históricos, **para** padronizar a classificação do suporte com integridade referencial.

- **Critérios de Aceitação**:
  - Permitir cadastro, edição (incluindo equipe padrão ativa), ativação e desativação lógica (`ativa = false`).
  - Bloquear exclusão física (`DELETE /api/categorias/{id}`) com `409 Conflict` caso exista qualquer chamado vinculado (`existsByCategoriaId`), oferecendo desativação imediata na interface.
  - Impedir que categorias inativas sejam utilizadas na abertura ou reclassificação de novos chamados, mantendo o histórico preservado.
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Cadastrar categoria)*: **Given** administrador autenticado **When** cadastra categoria com nome único e equipe ativa **Then** a categoria fica disponível para novos chamados.
  - *Cenário 2 (Proteção de categoria vinculada)*: **Given** categoria `Hardware` vinculada a chamados existentes **When** o administrador tenta excluí-la **Then** a API retorna `409 Conflict` e o frontend exibe alerta com botão direto **"Desativar Categoria"**, preservando todo o histórico.

##### **H12 / US15 — Emitir Relatórios e Indicadores de Atendimentos**
> **Como** administrador, **quero** consultar indicadores consolidados e exportar relatórios filtrados em PDF ou CSV, **para** monitorar eficiência operacional, SLA e demandas recorrentes.

- **Critérios de Aceitação**:
  - Permitir filtros combinados por período (`dataInicio`, `dataFim`), categoria, prioridade, equipe e status, rejeitando `dataInicio > dataFim` com `400 Bad Request`.
  - Exibir KPIs: `totalChamados`, `concluidos`, `pendentes`, `totalReaberturas`, `taxaReaberturaPercentual`, `tempoMedioAtendimentoMinutos` e agrupamentos (`porStatus`, `porPrioridade`, `porCategoria`, `porEquipe`).
  - Exportar relatórios binários válidos em `PDF` (`application/pdf`) e `CSV` (`text/csv; charset=UTF-8`).
- **Cenários de Teste (BDD)**:
  - *Cenário 1 (Consultar e exportar)*: **Given** administrador autenticado com período válido **When** consulta indicadores e solicita exportação `PDF` e `CSV` **Then** os KPIs são apresentados e os arquivos binários válidos são baixados.
  - *Cenário 2 (Período inválido)*: **Given** `dataInicio` posterior a `dataFim` **When** o administrador solicita indicadores ou exportação **Then** o sistema bloqueia a operação (`400`) e orienta corrigir o intervalo.

---

#### Histórias Transversais de Engenharia (`US1`, `US11`, `US12`)

| ID | História (Como / Quero / Para) | Critérios de Aceitação Principais | Cenário BDD (*Given–When–Then*) |
| :--- | :--- | :--- | :--- |
| **US1 — Auth & RBAC** | **Como** usuário, **quero** autenticar com e-mail ou matrícula e senha mantendo o JWT apenas em memória, **para** acessar exclusivamente as rotas e ações do meu papel. | `POST /api/auth/login` emite JWT `HS256`; frontend armazena token apenas em memória (`Signals`, zero `localStorage`/`sessionStorage`); `401` para ausente/expirado e `403` para papel indevido. | **Given** `SOLICITANTE` autenticado **When** tenta acessar `/admin/relatorios` ou `POST /api/categorias` **Then** o acesso é bloqueado com `403 Forbidden` sem expor dados administrativos. |
| **US11 — Filtros Dinâmicos** | **Como** usuário autorizado, **quero** filtrar chamados combinando múltiplos critérios com paginação, **para** localizar atendimentos rapidamente. | `GET /api/chamados` combina `status`, `prioridade`, `setor`, `categoriaId`, `tecnicoId`, `equipeId`, `dataInicio`, `dataFim`, `protocolo` e `termo` via JPA `Specification` (`page=0, size=20`). | **Given** filtros `status=ABERTO` e `prioridade=ALTA` **When** solicitante executa a busca **Then** a API retorna apenas seus próprios chamados compatíveis na página solicitada. |
| **US12 — Notificações (Observer)** | **Como** usuário, **quero** receber e gerenciar notificações automáticas a cada mudança de status, **para** acompanhar o atendimento sem verificações manuais constantes. | Publicação de `ChamadoStatusAlteradoEvent` gera `Notificacao` (`lida = false`) via `@EventListener`; listagem paginada com filtro `apenasNaoLidas`, marcação individual/lote e isolamento por destinatário (`403`). | **Given** usuário com notificações não lidas **When** marca uma notificação como lida (`PATCH /api/notificacoes/{id}/lida`) **Then** `lida` muda para `true` e o contador na sidebar é decrementado. |

---

## 3. Requisitos Funcionais e Não Funcionais

### 3.1 Requisitos Funcionais (Backend + Frontend)

| Código | Descrição do Requisito Funcional | Histórias | Endpoints / Telas Principais |
| :--- | :--- | :--- | :--- |
| **FR-001 / FR-002 / FR-003** | Autenticação via `POST /api/auth/login` (e-mail ou matrícula) com JWT `HS256`, sessão exclusivamente em memória no Angular (`AuthService`), RBAC para os 4 papéis e isolamento de posse para `SOLICITANTE`. | `US1`, `US3 (H2)` | `POST /api/auth/login`, `GET /api/auth/me`, `/login`, `/acesso-negado` |
| **FR-004 / FR-005 / FR-014** | Suporte estrito aos 5 estados (`ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`) e 3 prioridades (`BAIXA`, `MEDIA`, `ALTA`), rejeitando transições fora da máquina de estados. | `US2`–`US10` | `ChamadoService` (regras transacionais) |
| **FR-006 / FR-007** | Abertura de chamado pelo `SOLICITANTE` com protocolo único `CH-AAAAMMDD-NNNN`, histórico inicial e upload/download seguro de anexos (`PNG/JPG/JPEG/PDF/TXT` <= 5 MB). | `US2 (H1)` | `POST /api/chamados`, `/api/chamados/{id}/anexos`, `/solicitante/novo-chamado` |
| **FR-008 / FR-009** | Balcão do `ATENDENTE`: pesquisa de solicitantes ativos, abertura em nome de terceiro, edição (`PUT`) e classificação/encaminhamento (`PATCH /encaminhar`) restritos ao status `ABERTO`. | `US8 (H7)`, `US9 (H8)`, `US10 (H9)` | `POST /api/chamados/atendente`, `PUT /api/chamados/{id}`, `PATCH /api/chamados/{id}/encaminhar`, `/operacao/abrir-balcao` |
| **FR-010 / FR-011 / FR-012** | Fila priorizada do `TECNICO`, assunção atômica com proteção `409` contra dupla atribuição, listagem "Meus Atendimentos" e registro de diagnóstico + solução obrigatória. | `US4 (H4)`, `US5 (H5)`, `US6 (H6)` | `GET /api/chamados/fila`, `PATCH /api/chamados/{id}/assumir`, `PATCH /api/chamados/{id}/solucao`, `/operacao/fila`, `/operacao/meus-atendimentos` |
| **FR-013** | Confirmação de resolução (`CONCLUIDO` com `dataEncerramento`) ou reabertura com `motivo` obrigatório (`REABERTO` limpando `tecnico`) exclusiva ao `SOLICITANTE` dono em `AGUARDANDO_CONFIRMACAO`. | `US7 (H3)` | `PATCH /api/chamados/{id}/confirmar`, `PATCH /api/chamados/{id}/reabrir`, `/chamados/:id` |
| **FR-015 / FR-016 / FR-017** | Histórico cronológico imutável (`HistoricoChamado`), geração automática de notificações via padrão Observer (`ChamadoStatusAlteradoEvent`) e marcação de leitura individual ou em lote. | `US12` | `GET /api/chamados/{id}/historico`, `/api/notificacoes`, `/notificacoes` |
| **FR-018 / FR-019** | Filtros dinâmicos combináveis (`ChamadoSpecification`) com paginação no banco (`page=0, size=20`, máx. `100`) e validação `dataInicio <= dataFim`. | `US11`, `US15 (H12)` | `GET /api/chamados`, `/solicitante/chamados` |
| **FR-020 / FR-021 / FR-022** | CRUD administrativo de usuários, equipes e categorias (`ADMIN`), com unicidade (`409`), campos condicionais por papel, bloqueio `409` na exclusão de categoria vinculada e desativação lógica. | `US13 (H10)`, `US14 (H11)` | `/api/usuarios`, `/api/equipes`, `/api/categorias`, `/admin/usuarios`, `/admin/equipes`, `/admin/categorias` |
| **FR-023** | Painel gerencial de indicadores (KPIs e distribuições) e exportação filtrada em `PDF` e `CSV`. | `US15 (H12)` | `GET /api/relatorios/indicadores`, `GET /api/relatorios/exportar`, `/admin/relatorios` |
| **FR-FE-003 / FR-FE-004 / FR-FE-005** | Estados explícitos de carregamento, lista vazia e erro recuperável em todas as telas, validação reativa compatível com DTOs e mapeamento global de `ApiErrorResponse` (`400` `fieldErrors`, `401`, `403`, `404`, `409`). | `US1`–`US5` (Frontend) | `errorInterceptor`, `form-error-mapper.ts`, componentes `shared/` |

### 3.2 Requisitos Não Funcionais e Verificação Objetiva

| Categoria | Requisito Não Funcional | Forma de Verificação Objetiva |
| :--- | :--- | :--- |
| **Segurança (Auth / RBAC)** | Autenticação stateless JWT `HS256` (chave >= 256 bits) com senhas em BCrypt; `@EnableMethodSecurity` com `@PreAuthorize` em todos os controllers; no frontend, token armazenado estritamente em memória (`Signals`), sem gravação em `localStorage`/`sessionStorage`. | [SecurityRbacIntegrationTest.java](../backend/src/test/java/br/edu/uea/chamados/security/SecurityRbacIntegrationTest.java) (`401`/`403`) e [auth.service.spec.ts](../frontend/src/app/core/auth/auth.service.spec.ts) (`localStorage.length === 0` e `sessionStorage.length === 0`). |
| **Concorrência** | Garantia atômica de zero dupla atribuição quando dois técnicos tentam assumir o mesmo chamado simultaneamente (`@Lock(LockModeType.PESSIMISTIC_WRITE)` + `@Version`). | Teste multi-thread com `CountDownLatch` em [ChamadoServiceAndObserverTest.java](../backend/src/test/java/br/edu/uea/chamados/service/ChamadoServiceAndObserverTest.java) e teste de conflito `409` em [fila-atendimento-page.component.spec.ts](../frontend/src/app/features/operacao/fila-atendimento-page.component.spec.ts). |
| **Desempenho & Escalabilidade** | Filtros dinâmicos, ordenação da fila e paginação (`page=0, size=20`, máx. `100`) executados diretamente no banco via JPA `Specification`, `spring.jpa.open-in-view=false`, `LEFT JOIN FETCH` em consultas de dados e índices em `chamados` e `notificacoes`. | [ChamadoControllerIntegrationTest.java](../backend/src/test/java/br/edu/uea/chamados/controller/ChamadoControllerIntegrationTest.java). |
| **Integridade de Dados (JPA)** | Chaves `UUID` em todas as 11 entidades, `@Enumerated(EnumType.STRING)`, `@ManyToOne(fetch = FetchType.LAZY)` sem `CascadeType.REMOVE`/`ALL`, proibição de `@Data` em entidades e proteção contra exclusão de categorias vinculadas. | Testes `@DataJpaTest` em [DomainRepositoryTest.java](../backend/src/test/java/br/edu/uea/chamados/domain/DomainRepositoryTest.java) e [AdminAndRelatorioServiceTest.java](../backend/src/test/java/br/edu/uea/chamados/service/AdminAndRelatorioServiceTest.java). |
| **Documentação de API** | Documentação interativa completa de todos os endpoints, parâmetros, esquemas e autenticação `bearerAuth` via Swagger/OpenAPI 3 (`springdoc-openapi 2.10.1`). | Validação automatizada de `/v3/api-docs` e `/swagger-ui/index.html` em [ChamadosEndToEndTest.java](../backend/src/test/java/br/edu/uea/chamados/ChamadosEndToEndTest.java). |
| **Usabilidade & Qualidade Frontend** | Interface responsiva aderente ao protótipo Figma, acessibilidade de formulários, feedback imediato de validação (`fieldErrors`) e suíte automatizada de testes unitários/de componente. | `npm test -- --watch=false` (6 arquivos, 22 testes Vitest/TestBed) e build de produção (`npm run build`). |
| **Portabilidade & Implantação** | Empacotamento multi-stage (`backend/Dockerfile` não-root com JRE 21 Alpine + `frontend/Dockerfile` Node 22 → Nginx 1.27 Alpine) e orquestração com comando único (`docker compose up --build`), *healthchecks* e volumes persistentes (`pgdata`, `anexos_data`). | `docker compose config`, `docker compose up -d --build`, `docker compose ps` (3 containers `healthy`) e smoke test em `http://localhost:4200`. |

---

## 4. Modelo de Domínio e Diagramas UML

### 4.1 Entidades, Enums e Regras de Relacionamento

O modelo de domínio implementa **11 entidades JPA** e **4 enums** (`StatusChamado`, `Prioridade`, `Papel`, `AcaoHistorico`), utilizando:
- **Herança `JOINED`** na hierarquia de `Usuario` (`usuarios` como tabela base e `solicitantes`, `tecnicos`, `atendentes` e `administradores` como tabelas especializadas);
- **Identificadores `UUID`** em todas as tabelas;
- **Enums persistidos como `STRING`** (`@Enumerated(EnumType.STRING)`);
- **Associações `@ManyToOne(fetch = FetchType.LAZY)`** sem `CascadeType.REMOVE`, prevenindo exclusões acidentais em cascata;
- **Controle de versão otimista (`@Version Long version`)** na entidade `Chamado` combinado com lock pessimista na operação de assunção.

| Entidade | Tabela | Principais Atributos e Relacionamentos |
| :--- | :--- | :--- |
| **`Usuario`** *(abstrata)* | `usuarios` | `id (UUID)`, `nome`, `matricula (UNIQUE)`, `email (UNIQUE)`, `senhaHash (BCrypt)`, `papel`, `ativo`, `criadoEm`, `atualizadoEm`. |
| **`Solicitante`** | `solicitantes` | Estende `Usuario`; `setor`, `contato`. Abre `0..*` `Chamado`. |
| **`Tecnico`** | `tecnicos` | Estende `Usuario`; `especialidade`, `equipe (N:1 Equipe)`. Atende `0..*` `Chamado`. |
| **`Atendente`** | `atendentes` | Estende `Usuario`; `ramal`. Registra `0..*` `Chamado` no balcão. |
| **`Administrador`** | `administradores` | Estende `Usuario`; gerencia cadastros administrativos e relatórios. |
| **`Equipe`** | `equipes` | `id (UUID)`, `nome (UNIQUE)`, `setor`, `ativa`, `criadoEm`, `atualizadoEm`. |
| **`Categoria`** | `categorias` | `id (UUID)`, `nome (UNIQUE)`, `ativa`, `equipeResponsavel (N:1 opcional Equipe)`, `criadoEm`, `atualizadoEm`. |
| **`Chamado`** *(entidade central)* | `chamados` | `id (UUID)`, `protocolo (UNIQUE)`, `titulo`, `descricao`, `equipamento`, `setor`, `dataAbertura`, `dataEncerramento`, `prioridade`, `status`, `diagnostico`, `solucao`, `version`, `solicitante (N:1)`, `tecnico (N:1 opcional)`, `atendente (N:1 opcional)`, `categoria (N:1)`, `equipe (N:1 opcional)`. |
| **`HistoricoChamado`** | `historico_chamados` | `id (UUID)`, `chamado (N:1)`, `autor (N:1 Usuario)`, `dataHora`, `acao`, `statusAnterior`, `statusNovo`, `observacao`. |
| **`Anexo`** | `anexos` | `id (UUID)`, `chamado (N:1)`, `enviadoPor (N:1 Usuario)`, `nomeArquivo`, `tipoConteudo`, `tamanhoBytes`, `caminhoArmazenamento`, `dataEnvio`. |
| **`Notificacao`** | `notificacoes` | `id (UUID)`, `chamado (N:1)`, `destinatario (N:1 Usuario)`, `mensagem`, `dataEnvio`, `lida`. |

### 4.2 Diagrama de Classes UML

- **Diagrama conceitual de referência (Trabalho Prático 1)**: [docs/model-diagram.png](model-diagram.png)

![Diagrama de Domínio Original](model-diagram.png)

Abaixo está o **Diagrama de Classes UML completo** refletindo fielmente as entidades, enums, atributos e multiplicidades implementadas na camada `domain/`:

```mermaid
classDiagram
    class Usuario {
        <<abstract>>
        +UUID id
        +String nome
        +String matricula
        +String email
        +String senhaHash
        +Papel papel
        +boolean ativo
        +LocalDateTime criadoEm
        +LocalDateTime atualizadoEm
    }

    class Solicitante {
        +String setor
        +String contato
    }

    class Tecnico {
        +String especialidade
    }

    class Atendente {
        +String ramal
    }

    class Administrador {
    }

    class Equipe {
        +UUID id
        +String nome
        +String setor
        +boolean ativa
        +LocalDateTime criadoEm
        +LocalDateTime atualizadoEm
    }

    class Categoria {
        +UUID id
        +String nome
        +boolean ativa
        +LocalDateTime criadoEm
        +LocalDateTime atualizadoEm
    }

    class Chamado {
        +UUID id
        +String protocolo
        +String titulo
        +String descricao
        +String equipamento
        +String setor
        +LocalDateTime dataAbertura
        +LocalDateTime dataEncerramento
        +Prioridade prioridade
        +StatusChamado status
        +String diagnostico
        +String solucao
        +Long version
    }

    class HistoricoChamado {
        +UUID id
        +LocalDateTime dataHora
        +AcaoHistorico acao
        +StatusChamado statusAnterior
        +StatusChamado statusNovo
        +String observacao
    }

    class Anexo {
        +UUID id
        +String nomeArquivo
        +String tipoConteudo
        +Long tamanhoBytes
        +String caminhoArmazenamento
        +LocalDateTime dataEnvio
    }

    class Notificacao {
        +UUID id
        +String mensagem
        +LocalDateTime dataEnvio
        +boolean lida
    }

    class StatusChamado {
        <<enumeration>>
        ABERTO
        EM_ATENDIMENTO
        AGUARDANDO_CONFIRMACAO
        REABERTO
        CONCLUIDO
    }

    class Prioridade {
        <<enumeration>>
        BAIXA
        MEDIA
        ALTA
    }

    class Papel {
        <<enumeration>>
        SOLICITANTE
        TECNICO
        ATENDENTE
        ADMIN
    }

    class AcaoHistorico {
        <<enumeration>>
        ABERTURA
        ATUALIZACAO_DADOS
        ENCAMINHAMENTO
        ASSUNCAO
        REGISTRO_SOLUCAO
        CONFIRMACAO_RESOLUCAO
        REABERTURA
        ANEXO_ADICIONADO
    }

    Usuario <|-- Solicitante
    Usuario <|-- Tecnico
    Usuario <|-- Atendente
    Usuario <|-- Administrador

    Equipe "1" <-- "0..*" Tecnico : integra
    Equipe "0..1" <-- "0..*" Categoria : equipeResponsavel
    Solicitante "1" <-- "0..*" Chamado : solicitante
    Tecnico "0..1" <-- "0..*" Chamado : tecnico
    Atendente "0..1" <-- "0..*" Chamado : atendente
    Categoria "1" <-- "0..*" Chamado : categoria
    Equipe "0..1" <-- "0..*" Chamado : equipe
    Chamado "1" <-- "1..*" HistoricoChamado : chamado
    Usuario "1" <-- "0..*" HistoricoChamado : autor
    Chamado "1" <-- "0..*" Anexo : chamado
    Usuario "1" <-- "0..*" Anexo : enviadoPor
    Chamado "1" <-- "0..*" Notificacao : chamado
    Usuario "1" <-- "0..*" Notificacao : destinatario
```

### 4.3 Diagrama de Máquina de Estados do Chamado

```mermaid
stateDiagram-v2
    [*] --> ABERTO : Abertura (SOLICITANTE ou ATENDENTE)
    note right of ABERTO : ATENDENTE pode editar ou encaminhar enquanto ABERTO
    ABERTO --> EM_ATENDIMENTO : Assumir Chamado (TECNICO + Lock Pessimista)
    EM_ATENDIMENTO --> AGUARDANDO_CONFIRMACAO : Registrar Diagnóstico e Solução (TECNICO responsável)
    AGUARDANDO_CONFIRMACAO --> CONCLUIDO : Confirmar Resolução (SOLICITANTE dono)
    AGUARDANDO_CONFIRMACAO --> REABERTO : Reabrir com Motivo (SOLICITANTE dono, limpa técnico)
    REABERTO --> EM_ATENDIMENTO : Assumir Chamado novamente (TECNICO + Lock Pessimista)
    CONCLUIDO --> [*]
```

---

## 5. Lista de Tarefas do Spec Kit Associadas às Funcionalidades

O projeto seguiu a metodologia **Spec-Driven Development** utilizando o **Spec Kit**, mantendo a constituição arquitetural em [.specify/memory/constitution.md](../.specify/memory/constitution.md) e duas especificações versionadas: `001-chamados-suporte-ti` (Backend RESTful — **56 tarefas em 6 fases**) e `002-frontend-chamados-ti` (Frontend Angular e Monorepositório — **51 tarefas em 5 fases**).

### 5.1 Backend — [specs/001-chamados-suporte-ti/tasks.md](../specs/001-chamados-suporte-ti/tasks.md)

| Fase | Tarefas | Funcionalidades Entregues |
| :--- | :--- | :--- |
| **Fase 1: Domínio e Repositories** | `T001`–`T016` | Setup Maven Wrapper + Spring Boot `3.5.16` + Java 21, 4 enums `STRING`, 11 entidades JPA (`Usuario` `JOINED` + subclasses, `Equipe`, `Categoria`, `Chamado`, `HistoricoChamado`, `Anexo`, `Notificacao`), repositories (`ChamadoRepository.findByIdForUpdate` com lock pessimista e `existsByCategoriaId`) e testes `@DataJpaTest` (`DomainRepositoryTest`). |
| **Fase 2: Serviços, Regras e Observer** | `T017`–`T030` | Exceções de domínio (`400/401/403/404/409`), `ChamadoStatusAlteradoEvent` + listeners `HistoricoChamadoListener` e `NotificacaoChamadoListener`, `ProtocoloGeneratorService`, `ChamadoService` (máquina de estados + concorrência), `AnexoService`, `NotificacaoService`, `EquipeService`, `UsuarioService`, `CategoriaService` (proteção `409`), `RelatorioService` (`PDF`/`CSV`) e testes unitários/multi-thread (`CountDownLatch`). |
| **Fase 3: DTOs, Controllers e Filtros** | `T031`–`T040` | DTOs Java `record` com Bean Validation, `DtoMapper`, `ChamadoSpecification` (filtros dinâmicos + fila ordenada por prioridade e data), `GlobalExceptionHandler` (`ApiErrorResponse`), controllers REST `/api/*` e testes MockMvc (`ChamadoControllerIntegrationTest`). |
| **Fase 4: Segurança JWT e RBAC** | `T041`–`T046` | `JwtProperties`, `CustomUserDetailsService`, `JwtTokenService` (`HS256`), `SecurityConfig` stateless, `RestSecurityExceptionHandlers`, `@PreAuthorize` em todos os controllers, `AuthController` (`/api/auth/login` e `/me`) e `SecurityRbacIntegrationTest`. |
| **Fase 5: Swagger/OpenAPI e Dados `dev`** | `T047`–`T051` | `OpenApiConfig` (`bearerAuth`), anotações Swagger nos controllers, perfil `dev` (H2 modo PostgreSQL), script `data.sql` com os 4 perfis e 6 chamados nos 5 estados, e suíte E2E (`ChamadosEndToEndTest`). |
| **Fase 6: PostgreSQL e Docker** | `T052`–`T056` | Perfil `prod` (`application-prod.properties`), `ProdSeedInitializer` idempotente, `Dockerfile` multi-stage não-root, `docker-compose.yml`, `.env.example`, `README.md` e validação completa em containers. |

#### Rastreabilidade Backend (`História → Tarefas`)

| História | Papel | Tarefas Associadas |
| :--- | :--- | :--- |
| **US1** — Autenticação e RBAC | Todos | `T006`, `T041`–`T046` |
| **US2 (H1)** — Abrir chamado + anexos | Solicitante | `T009`, `T011`, `T014`, `T020`, `T021`, `T025`, `T032`, `T036`, `T037` |
| **US3 (H2)** — Acompanhar chamado | Solicitante | `T010`, `T015`, `T024`, `T035`, `T036` |
| **US4 (H4)** — Visualizar fila | Técnico | `T009`, `T023`, `T034`, `T036` |
| **US5 (H5)** — Assumir chamado (`409` concorrência) | Técnico | `T009`, `T014`, `T023`, `T030`, `T036` |
| **US6 (H6)** — Registrar solução | Técnico | `T023`, `T030`, `T032`, `T036` |
| **US7 (H3)** — Confirmar ou reabrir | Solicitante | `T024`, `T030`, `T032`, `T036` |
| **US8 (H7)** — Abrir no balcão p/ funcionário | Atendente | `T007`, `T013`, `T021`, `T032`, `T036` |
| **US9 (H8)** — Classificar e encaminhar | Atendente | `T008`, `T022`, `T032`, `T036` |
| **US10 (H9)** — Atualizar dados em `ABERTO` | Atendente | `T022`, `T032`, `T036` |
| **US11** — Filtros dinâmicos + paginação | Todos (por escopo) | `T014`, `T024`, `T031`, `T034`, `T036`, `T040` |
| **US12** — Notificações (Observer) | Todos | `T012`, `T015`, `T018`, `T019`, `T026`, `T030`, `T033`, `T038` |
| **US13 (H10)** — Usuários e equipes | Administrador | `T005`, `T007`, `T013`, `T027`, `T033`, `T039` |
| **US14 (H11)** — Categorias e proteção `409` | Administrador | `T008`, `T014`, `T028`, `T030`, `T033`, `T039` |
| **US15 (H12)** — Relatórios PDF/CSV | Administrador | `T029`, `T030`, `T033`, `T039` |

### 5.2 Frontend & Monorepositório — [specs/002-frontend-chamados-ti/tasks.md](../specs/002-frontend-chamados-ti/tasks.md)

| Fase | Tarefas | Histórias | Funcionalidades Entregues |
| :--- | :--- | :---: | :--- |
| **Fase 1: Monorepo, Base Angular & Auth** | `T001`–`T019` | `US1` | Reorganização `backend/` via `git mv`, criação de `frontend/` (`--skip-git`), `proxy.conf.json`, tokens visuais Figma, componentes compartilhados (`LoadingState`, `EmptyState`, `ErrorBanner`, `Pagination`, `ConfirmDialog`, badges), `AuthService` em memória (`Signals`), `authInterceptor`, `errorInterceptor`, `authGuard`/`roleGuard`/`guestGuard`, `ShellLayoutComponent`, `LoginPageComponent`, páginas `403`/`404` e testes unitários. |
| **Fase 2: Portal do Solicitante** | `T020`–`T029` | `US2` (`H1`–`H3`) | Serviços (`ChamadoApiService`, `AnexoApiService`, `NotificacaoApiService`), `file-validator.ts`, `MeusChamadosPageComponent`, `AbrirChamadoPageComponent`, `ChamadoDetalhePageComponent` (histórico, anexos, confirmar/reabrir), `NotificacoesPageComponent` (contador reativo na sidebar) e testes unitários. |
| **Fase 3: Operação Técnico & Atendente** | `T030`–`T038` | `US3` & `US4` (`H4`–`H9`) | `UsuarioApiService`, `FilaAtendimentoPageComponent` (assunção com tratamento `409` + recarga automática), `MeusAtendimentosPageComponent`, registro de diagnóstico/solução no detalhe, `AbrirBalcaoPageComponent` (bloqueio visual de solicitantes inativos), `EncaminharEditarChamadoComponent` (restrito a `ABERTO`) e testes unitários. |
| **Fase 4: Administração & Relatórios** | `T039`–`T046` | `US5` (`H10`–`H12`) | `AdminApiService`, `RelatorioApiService`, `CategoriasAdminPageComponent` (bloqueio `409` com botão **"Desativar Categoria"**), `EquipesAdminPageComponent`, `UsuariosAdminPageComponent` (campos condicionais por papel), `RelatoriosAdminPageComponent` (KPIs, validação `dataInicio <= dataFim` e exportação `PDF`/`CSV`) e testes unitários. |
| **Fase 5: Docker Nginx + Compose Integrado** | `T047`–`T051` | Cross | `frontend/nginx.conf` (proxy `/api/` e fallback SPA), `frontend/Dockerfile` multi-stage, `docker-compose.yml` com 3 serviços (`db`, `backend`, `frontend`), `.env.example`, `README.md` e validação E2E em containers. |

---

## 6. Decisões de Projeto, Arquitetura e Protótipo no Figma

### 6.1 Decisões Arquiteturais e Justificativas

1. **Monorepositório simétrico (`backend/` + `frontend/`)**:
   - Mantém um único histórico Git (`.git/` na raiz), preserva os artefatos do Spec Kit (`.specify/`, `specs/`, `docs/`) e possibilita subir toda a solução com um único comando `docker compose up --build`.
2. **Arquitetura em Camadas no Backend (`Java 21 + Spring Boot 3.5.16`)**:
   - Separação estrita entre `Controller` (contrato HTTP, validação `@Valid`, anotações OpenAPI e `@PreAuthorize`), `Service` (regras de negócio, `@Transactional`, máquina de estados e publicação de eventos), `Repository` (acesso a dados JPA/Specification/Lock) e `Model` (entidades de domínio isoladas por DTOs `record`).
   - Escolha de **Spring Security OAuth2 Resource Server (`NimbusJwtEncoder`/`NimbusJwtDecoder` HS256)** para evitar bibliotecas JWT de terceiros desatualizadas e manter autenticação 100% stateless.
   - Dois perfis dedicados: `dev` com **H2 em modo PostgreSQL** + `data.sql` para testes rápidos e desenvolvimento local, e `prod` com **PostgreSQL 16** + `ProdSeedInitializer` idempotente para execução em Docker.
3. **Angular 22 Standalone + Signals + Reactive Forms no Frontend**:
   - **Standalone Components + Lazy Loading** eliminam boilerplate de `NgModule` e reduzem o bundle inicial.
   - **Angular Signals em `AuthService`** permitem armazenar o `accessToken` JWT e a sessão **exclusivamente em memória** (prevenindo exposição do token via XSS em `localStorage`/`sessionStorage`), com propagação reativa imediata para o `ShellLayoutComponent` e contador de notificações não lidas.
   - **Reactive Forms** espelham com precisão as regras do Bean Validation da API e recebem erros `fieldErrors` do backend diretamente via `form-error-mapper.ts`.
   - **Guards e Interceptors funcionais** centralizam autenticação (`Bearer`), controle de acesso por papel e tratamento padronizado de `400`, `401`, `403`, `404` e `409`.
4. **Proxy Reverso Transparente `/api/` (Dev e Prod)**:
   - O frontend realiza todas as chamadas sobre caminhos relativos `/api/...`, evitando problemas de CORS tanto em desenvolvimento (`frontend/proxy.conf.json` → `http://localhost:8080`) quanto em produção (`frontend/nginx.conf` → `http://backend:8080/api/`, com `client_max_body_size 10m` para suportar anexos de até 5 MB e `try_files $uri $uri/ /index.html;` para rotas SPA).
5. **Proteção de Concorrência e Integridade Referencial**:
   - A assunção na fila usa `@Lock(LockModeType.PESSIMISTIC_WRITE)` (`SELECT ... FOR UPDATE`) combinado com `@Version`, eliminando condições de corrida sob acessos simultâneos.
   - Categorias vinculadas a chamados não podem ser excluídas fisicamente (`existsByCategoriaId` → `409 Conflict`), preservando a integridade histórica e orientando o administrador à desativação lógica (`PATCH /api/categorias/{id}/desativar`).

### 6.2 Protótipo no Figma e Mapeamento para o Frontend

- **Link do Protótipo no Figma**: [https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-82&t=eHAmw4lmDh3ndAJp-1](https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-82&t=eHAmw4lmDh3ndAJp-1)

A interface web preserva a identidade visual (`Inter`, primária `#2563EB`, texto/navegação `#0F172A`, superfície `#F8FAFC` e badges semânticos para status e prioridade) e traduz as 5 telas do protótipo para as rotas Angular:

| Tela no Protótipo Figma | Rota(s) Angular Implementadas | Componente(s) Principal(is) |
| :--- | :--- | :--- |
| **Tela 1 — Login** | `/login` | `LoginPageComponent` |
| **Tela 2 — Meus Chamados (Solicitante)** | `/solicitante/chamados`, `/notificacoes` | `MeusChamadosPageComponent`, `NotificacoesPageComponent` |
| **Tela 3 — Abrir Chamado & Detalhe / Confirmar Solução** | `/solicitante/novo-chamado`, `/chamados/:id` | `AbrirChamadoPageComponent`, `ChamadoDetalhePageComponent` |
| **Tela 4 — Fila de Atendimento & Operação (Técnico/Atendente)** | `/operacao/fila`, `/operacao/meus-atendimentos`, `/operacao/abrir-balcao` | `FilaAtendimentoPageComponent`, `MeusAtendimentosPageComponent`, `AbrirBalcaoPageComponent`, `EncaminharEditarChamadoComponent` |
| **Tela 5 — Painel Admin & Relatórios** | `/admin/relatorios`, `/admin/categorias`, `/admin/equipes`, `/admin/usuarios` | `RelatoriosAdminPageComponent`, `CategoriasAdminPageComponent`, `EquipesAdminPageComponent`, `UsuariosAdminPageComponent` |

---

## 7. Padrões de Projeto Utilizados com Trechos Reais do Código

Além dos **4 padrões obrigatórios** exigidos pelo edital (**Repository**, **Service**, **DTO** e **Observer**), o projeto aplica os padrões **Specification** (para consultas dinâmicas no banco) e **Interceptor Funcional / Estado Reativo com Signals** no frontend. Todos os trechos abaixo foram extraídos diretamente do código-fonte real do repositório.

### 7.1 Padrão Repository (`JpaRepository`, `JpaSpecificationExecutor` e Lock Pessimista)

Em [ChamadoRepository.java](../backend/src/main/java/br/edu/uea/chamados/repository/ChamadoRepository.java#L15-L30), a camada de persistência abstrai consultas com `@EntityGraph`, validação de vínculo referencial (`existsByCategoriaId`) e bloqueio pessimista para impedir dupla atribuição:

```java
public interface ChamadoRepository extends JpaRepository<Chamado, UUID>, JpaSpecificationExecutor<Chamado> {

    @EntityGraph(attributePaths = {"solicitante", "tecnico", "atendente", "categoria", "equipe"})
    Optional<Chamado> findWithDetailsById(UUID id);

    @EntityGraph(attributePaths = {"solicitante", "tecnico", "atendente", "categoria", "equipe"})
    Optional<Chamado> findByProtocolo(String protocolo);

    boolean existsByProtocolo(String protocolo);

    boolean existsByCategoriaId(UUID categoriaId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Chamado c where c.id = :id")
    Optional<Chamado> findByIdForUpdate(@Param("id") UUID id);
}
```

### 7.2 Padrão Service (Regras Transacionais e Máquina de Estados)

Em [ChamadoService.java](../backend/src/main/java/br/edu/uea/chamados/service/ChamadoService.java#L295-L339), a camada de serviço encapsula a regra de negócio da assunção concorrente, valida invariantes de domínio e dispara o evento de mudança de status:

```java
    @Transactional
    public Chamado assumirChamado(UUID chamadoId, UUID tecnicoId) {
        Chamado chamado = chamadoRepository.findByIdForUpdate(chamadoId)
                .orElseThrow(() -> new ResourceNotFoundException("Chamado não encontrado."));

        Tecnico tecnico = tecnicoRepository.findById(tecnicoId)
                .orElseThrow(() -> new ResourceNotFoundException("Técnico não encontrado."));
        if (!tecnico.isAtivo()) {
            throw new ForbiddenOperationException("Técnico inativo não pode assumir chamados.");
        }

        if (chamado.getTecnico() != null) {
            throw new BusinessConflictException(
                    "Chamado já assumido pelo técnico %s.".formatted(chamado.getTecnico().getNome())
            );
        }

        if (chamado.getStatus() != StatusChamado.ABERTO && chamado.getStatus() != StatusChamado.REABERTO) {
            throw new BusinessConflictException(
                    "Somente chamados ABERTOS ou REABERTOS sem responsável podem ser assumidos (status atual: %s)."
                            .formatted(chamado.getStatus())
            );
        }

        StatusChamado statusAnterior = chamado.getStatus();
        chamado.setTecnico(tecnico);
        if (chamado.getEquipe() == null) {
            chamado.setEquipe(tecnico.getEquipe());
        }
        chamado.setStatus(StatusChamado.EM_ATENDIMENTO);
        chamado = chamadoRepository.saveAndFlush(chamado);
        inicializarAssociacoes(chamado);

        publicarEvento(
                chamado,
                AcaoHistorico.ASSUNCAO,
                statusAnterior,
                StatusChamado.EM_ATENDIMENTO,
                tecnico.getId(),
                null,
                false,
                "Chamado assumido pelo técnico %s.".formatted(tecnico.getNome())
        );
        return chamado;
    }
```

### 7.3 Padrão DTO (Java `record`s com Bean Validation + `DtoMapper`)

As fronteiras da API isolam completamente as entidades JPA por meio de Java `record`s imutáveis ([AbrirChamadoRequest.java](../backend/src/main/java/br/edu/uea/chamados/dto/chamado/AbrirChamadoRequest.java#L10-L31)) e mapeamento centralizado ([DtoMapper.java](../backend/src/main/java/br/edu/uea/chamados/dto/DtoMapper.java#L29-L47)):

```java
public record AbrirChamadoRequest(
        @NotBlank(message = "O título é obrigatório.")
        @Size(max = 150, message = "O título deve ter no máximo 150 caracteres.")
        String titulo,

        @NotBlank(message = "A descrição é obrigatória.")
        String descricao,

        @Size(max = 120, message = "O equipamento deve ter no máximo 120 caracteres.")
        String equipamento,

        @NotBlank(message = "O setor é obrigatório.")
        @Size(max = 100, message = "O setor deve ter no máximo 100 caracteres.")
        String setor,

        @NotNull(message = "A categoria é obrigatória.")
        UUID categoriaId,

        @NotNull(message = "A prioridade é obrigatória.")
        Prioridade prioridade
) {
}
```

```java
    public static ChamadoResumoResponse toResumo(Chamado c) {
        return new ChamadoResumoResponse(
                c.getId(),
                c.getProtocolo(),
                c.getTitulo(),
                c.getSetor(),
                c.getPrioridade(),
                c.getStatus(),
                c.getDataAbertura(),
                c.getSolicitante().getId(),
                c.getSolicitante().getNome(),
                c.getTecnico() != null ? c.getTecnico().getId() : null,
                c.getTecnico() != null ? c.getTecnico().getNome() : null,
                c.getCategoria().getId(),
                c.getCategoria().getNome(),
                c.getEquipe() != null ? c.getEquipe().getId() : null,
                c.getEquipe() != null ? c.getEquipe().getNome() : null
        );
    }
```

### 7.4 Padrão Observer (`ApplicationEventPublisher` + `@EventListener`)

Toda transição relevante de chamado publica o evento imutável [ChamadoStatusAlteradoEvent.java](../backend/src/main/java/br/edu/uea/chamados/event/ChamadoStatusAlteradoEvent.java#L9-L24), observado de forma desacoplada por dois listeners ordenados:
1. [HistoricoChamadoListener.java](../backend/src/main/java/br/edu/uea/chamados/event/HistoricoChamadoListener.java#L24-L40) (`@Order(1)`) grava a trilha de auditoria em `historico_chamados`;
2. [NotificacaoChamadoListener.java](../backend/src/main/java/br/edu/uea/chamados/event/NotificacaoChamadoListener.java#L31-L49) (`@Order(2)`) resolve os destinatários conforme a ação e persiste as notificações não lidas:

```java
public record ChamadoStatusAlteradoEvent(
        UUID chamadoId,
        String protocolo,
        AcaoHistorico acao,
        StatusChamado statusAnterior,
        StatusChamado statusNovo,
        UUID autorId,
        UUID solicitanteId,
        UUID tecnicoAtualId,
        UUID tecnicoAnteriorId,
        UUID equipeId,
        boolean abertoPorAtendente,
        String observacao,
        LocalDateTime ocorridoEm
) {
}
```

```java
    @EventListener
    @Order(1)
    public void onChamadoStatusAlterado(ChamadoStatusAlteradoEvent event) {
        Chamado chamadoRef = chamadoRepository.getReferenceById(event.chamadoId());
        Usuario autorRef = usuarioRepository.getReferenceById(event.autorId());

        HistoricoChamado historico = new HistoricoChamado(
                chamadoRef,
                autorRef,
                event.acao(),
                event.statusAnterior(),
                event.statusNovo(),
                event.observacao()
        );
        historico.setDataHora(event.ocorridoEm() != null ? event.ocorridoEm() : LocalDateTime.now());
        historicoChamadoRepository.save(historico);
    }
```

```java
    @EventListener
    @Order(2)
    public void onChamadoStatusAlterado(ChamadoStatusAlteradoEvent event) {
        Set<UUID> destinatarios = resolverDestinatarios(event);
        if (destinatarios.isEmpty()) {
            return;
        }

        Chamado chamadoRef = chamadoRepository.getReferenceById(event.chamadoId());
        String mensagem = construirMensagem(event);
        LocalDateTime dataEnvio = event.ocorridoEm() != null ? event.ocorridoEm() : LocalDateTime.now();

        for (UUID destinatarioId : destinatarios) {
            Usuario destinatarioRef = usuarioRepository.getReferenceById(destinatarioId);
            Notificacao notificacao = new Notificacao(chamadoRef, destinatarioRef, mensagem);
            notificacao.setDataEnvio(dataEnvio);
            notificacaoRepository.save(notificacao);
        }
    }
```

### 7.5 Padrão Specification (Filtros Dinâmicos e Ordenação Semântica da Fila)

Em [ChamadoSpecification.java](../backend/src/main/java/br/edu/uea/chamados/repository/spec/ChamadoSpecification.java#L82-L116), a fila técnica combina predicados dinâmicos com ordenação `CASE WHEN` por prioridade (`ALTA` > `MEDIA` > `BAIXA`) e `dataAbertura ASC` diretamente no banco de dados:

```java
    public static Specification<Chamado> filaTecnica(
            Prioridade prioridade,
            UUID categoriaId,
            String setor,
            UUID equipeId
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(root.get("status").in(StatusChamado.ABERTO, StatusChamado.REABERTO));
            predicates.add(cb.isNull(root.get("tecnico")));

            if (prioridade != null) {
                predicates.add(cb.equal(root.get("prioridade"), prioridade));
            }
            if (categoriaId != null) {
                predicates.add(cb.equal(root.get("categoria").get("id"), categoriaId));
            }
            if (setor != null && !setor.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("setor")), "%" + setor.trim().toLowerCase() + "%"));
            }
            if (equipeId != null) {
                predicates.add(cb.equal(root.get("equipe").get("id"), equipeId));
            }

            if (isDataQuery(query)) {
                fetchManyToOneAssociations(root);
                Expression<Object> prioridadePeso = cb.selectCase()
                        .when(cb.equal(root.get("prioridade"), Prioridade.ALTA), 1)
                        .when(cb.equal(root.get("prioridade"), Prioridade.MEDIA), 2)
                        .otherwise(3);
                query.orderBy(cb.asc(prioridadePeso), cb.asc(root.get("dataAbertura")));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
```

### 7.6 Padrão Interceptor Funcional e Estado Reativo em Memória (Frontend Angular)

Em [auth.interceptor.ts](../frontend/src/app/core/interceptors/auth.interceptor.ts#L5-L23), a injeção do cabeçalho `Authorization: Bearer` é desacoplada dos serviços HTTP, lendo o token mantido estritamente em memória via `signal` em [auth.service.ts](../frontend/src/app/core/auth/auth.service.ts#L27-L36):

```ts
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.accessToken();

  const isApiRequest = req.url.startsWith('/api/');
  const isLoginRequest = req.url === '/api/auth/login';

  if (!token || !isApiRequest || isLoginRequest) {
    return next(req);
  }

  const authenticatedReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  return next(authenticatedReq);
};
```

```ts
  // Armazenamento estritamente em memória (proibido localStorage/sessionStorage).
  private readonly sessaoSignal = signal<SessaoUsuario | null>(null);
  private readonly unreadNotificationsSignal = signal<number>(0);

  readonly sessao = this.sessaoSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.sessaoSignal() !== null);
  readonly accessToken = computed(() => this.sessaoSignal()?.accessToken ?? null);
  readonly currentRole = computed<Papel | null>(() => this.sessaoSignal()?.papel ?? null);
```

---

## 8. Desafios Enfrentados, Soluções Adotadas e Uso/Revisão de Código com IA

### 8.1 Principais Desafios Técnicos e Soluções

1. **Alinhamento entre contratos documentados e rotas reais da API**:
   - *Desafio*: rascunhos iniciais de especificação mencionavam o prefixo `/api/v1/...`, enquanto os controllers Java reais expõem `/api/...` (`/api/auth`, `/api/chamados`, `/api/categorias`, etc.). Além disso, `UsuarioService.listar` restringe a listagem do `ATENDENTE` ao repositório de `Solicitante` sem filtrar por `ativo`, e `ChamadoSpecification` trata `termo` (título/descrição) separado de `protocolo` (match exato).
   - *Solução*: auditoria direta de todos os controllers e serviços Java antes da implementação do frontend, preservando a API intacta, implementando campos distintos de `termo` e `protocolo` em `MeusChamadosPageComponent` e adicionando sinalização e bloqueio visual para solicitantes com `ativo === false` em `AbrirBalcaoPageComponent`.

2. **Diretório de build do Angular 22 no `Dockerfile` e `HEALTHCHECK` IPv6 no Nginx Alpine**:
   - *Desafio*: o builder `@angular/build:application` do Angular 22 gera os artefatos compilados em `dist/frontend/browser` (e não diretamente em `dist/frontend`), e containers Nginx Alpine podem falhar *healthchecks* quando `localhost` resolve para IPv6 (`::1`) sem `listen [::]:80;`.
   - *Solução*: verificação prévia da árvore `dist/` ajustando [frontend/Dockerfile](../frontend/Dockerfile#L16) (`COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html`), adição de `listen [::]:80;` em [frontend/nginx.conf](../frontend/nginx.conf#L3) e *healthcheck* apontando explicitamente para `http://127.0.0.1/`.

3. **Portabilidade entre H2 (`dev`) e PostgreSQL 16 (`prod`) sem perda de dados entre reinícios**:
   - *Desafio*: o perfil `dev` recria o banco em memória a cada boot usando `data.sql`, mas executar `data.sql` indiscriminadamente sobre um PostgreSQL persistente em `prod` causaria erros de chave duplicada em reinicializações do container.
   - *Solução*: configuração do H2 em `MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE` em `application-dev.properties` para manter SQL compatível, enquanto `application-prod.properties` define `spring.sql.init.mode=never` e aciona [`ProdSeedInitializer.java`](../backend/src/main/java/br/edu/uea/chamados/config/ProdSeedInitializer.java) apenas quando `usuarioRepository.count() == 0` (seed 100% idempotente).

4. **Execução de testes no Windows com PowerShell restrito e Vitest/TestBed**:
   - *Desafio*: a política de execução do PowerShell bloqueava `npm.ps1`, e chamadas a `TestBed.overrideProvider` após `TestBed.inject(...)` falhavam com `Cannot override provider when the test module has already been instantiated`.
   - *Solução*: uso de `npm.cmd` nas execuções automatizadas no Windows e refatoração das suítes de teste para utilizar `BehaviorSubject` compartilhado no provider `ActivatedRoute` configurado no `beforeEach`.

### 8.2 Uso Responsável de IA e Exemplo Real de Revisão de Código

O desenvolvimento utilizou agentes de IA como apoio de engenharia sob disciplina estrita do **Spec Kit** (constituição, especificações, planos, tarefas e validação automatizada ao final de cada fase). Todo código gerado passou por compilação, execução de testes automatizados e revisão humana antes de avançar de fase.

**Caso real de revisão e correção de código gerado por IA**:
Durante a implementação da Fase 4 em [categorias-admin-page.component.ts](../frontend/src/app/features/admin/categorias-admin-page.component.ts), o template inline inicialmente gerado utilizava concatenação com aspas escapadas dentro de uma expressão Angular no diálogo de confirmação:

```html
<!-- Versão inicial gerada pela IA (falhou na compilação com NG5002) -->
<app-confirm-dialog
  [message]="'Deseja excluir a categoria \"' + (pendingDelete()?.nome ?? '') + '\"?'"
/>
```

Ao executar a verificação automatizada (`ng test --watch=false`), o compilador Angular acusou o erro **`NG5002: Opening tag "app-confirm-dialog" not terminated`**, pois o escape `\"` dentro da *template string* TypeScript era resolvido pelo JavaScript antes do parser HTML do Angular, encerrando prematuramente o atributo `message`.

**Correção aplicada após revisão técnica**: extração da mensagem para uma propriedade reativa `computed()` tipada na classe do componente ([categorias-admin-page.component.ts](../frontend/src/app/features/admin/categorias-admin-page.component.ts#L256-L259)):

```ts
  readonly deleteConfirmMessage = computed(() => {
    const nome = this.pendingDelete()?.nome ?? '';
    return `Deseja excluir a categoria "${nome}"? Categorias com chamados vinculados não podem ser excluídas.`;
  });
```

```html
<app-confirm-dialog
  [open]="pendingDelete() !== null"
  title="Confirmar exclusão de categoria"
  [message]="deleteConfirmMessage()"
/>
```

Após a refatoração, a compilação (`ng build`) e todos os **22 testes unitários em 6 arquivos** passaram sem erros nem avisos.

---

## 9. Instruções de Execução (Docker Compose e Ambiente Local)

### 9.1 Pré-requisitos
- **Via Docker Compose (Recomendado)**: **Git** e **Docker Desktop** ativo (Docker Engine + Docker Compose v2+).
- **Local (Sem Docker)**: **Git**, **Java 21 LTS** (Maven Wrapper já incluído em `backend/`) e **Node.js 22+ / npm**.

### 9.2 Execução Completa via Docker Compose (`db` + `backend` + `frontend`)

Na raiz do monorepositório (`chamados-ti-api/`):

```bash
# 1. (Opcional) Personalizar variáveis de ambiente a partir do modelo
cp .env.example .env

# 2. Construir e subir PostgreSQL 16, Backend Spring Boot (prod) e Frontend Angular + Nginx
docker compose up --build
```

Para executar em segundo plano e verificar o status `healthy` dos 3 containers:

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f
```

Para encerrar os serviços preservando os dados em `pgdata` e `anexos_data`:

```bash
docker compose down
```

#### Variáveis de Ambiente (`.env.example` / `docker-compose.yml`)

| Variável | Padrão | Descrição |
| :--- | :--- | :--- |
| `FRONTEND_PORT` | `4200` | Porta exposta no host para o Nginx do frontend (porta interna `80`) |
| `API_PORT` | `8080` | Porta exposta no host para a API Spring Boot |
| `DB_PORT` | `5432` | Porta exposta no host para o PostgreSQL 16 |
| `DB_NAME` | `chamadosdb` | Nome da base PostgreSQL |
| `DB_USERNAME` | `chamados` | Usuário do PostgreSQL |
| `DB_PASSWORD` | `chamados123` | Senha do PostgreSQL |
| `JPA_DDL_AUTO` | `update` | Estratégia Hibernate DDL em `prod` (`update` ou `validate`) |
| `JWT_SECRET` | `chamados-ti-uea-prod-secret-key-change-me-256-bits-2026` | Segredo HMAC `HS256` (>= 32 bytes / 256 bits) |
| `JWT_EXPIRATION_SECONDS` | `3600` | Tempo de expiração do token JWT em segundos |
| `APP_SEED_ENABLED` | `true` | Habilita o seed inicial idempotente (`ProdSeedInitializer`) quando o banco está vazio |

### 9.3 Execução Local em Desenvolvimento (Sem Docker)

**Terminal 1 — Backend Spring Boot (`dev` com H2 em memória + `data.sql`)**:

```powershell
cd backend
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

- Console H2 (disponível somente em `dev`): `http://localhost:8080/h2-console` (`JDBC URL`: `jdbc:h2:mem:chamadosdb`, usuário `sa`, senha vazia).

**Terminal 2 — Frontend Angular (`ng serve` com proxy `/api/**` → `http://localhost:8080`)**:

```bash
cd frontend
npm install
npm test -- --watch=false
npm run build
npm start
```

### 9.4 Endereços de Acesso e Credenciais de Teste

- **Frontend Angular**: `http://localhost:4200`
- **Backend API / Swagger UI**: `http://localhost:8080/swagger-ui/index.html`
- **OpenAPI JSON**: `http://localhost:8080/v3/api-docs`
- **Protótipo no Figma**: [Sistema de Chamados de TI (Figma)](https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-82&t=eHAmw4lmDh3ndAJp-1)

As credenciais cadastradas no script [`backend/src/main/resources/data.sql`](../backend/src/main/resources/data.sql) (perfil `dev`) e em [`ProdSeedInitializer.java`](../backend/src/main/java/br/edu/uea/chamados/config/ProdSeedInitializer.java) (Docker/`prod`) aceitam login por **e-mail** ou **matrícula**:

| Perfil (Papel) | Nome | E-mail | Matrícula | Senha | Disponibilidade |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Solicitante** (`SOLICITANTE`) | Maria Financeiro | `solicitante1@uea.edu.br` | `SOL001` | `Solicitante@123` | Docker (`prod`) e Local (`dev` / `data.sql`) |
| **Solicitante 2** (`SOLICITANTE`) | Pedro RH | `solicitante2@uea.edu.br` | `SOL002` | `Solicitante@123` | Local (`dev` / `data.sql`) |
| **Técnico** (`TECNICO`) | Carlos Técnico | `tecnico1@uea.edu.br` | `TEC001` | `Tecnico@123` | Docker (`prod`) e Local (`dev` / `data.sql`) |
| **Técnico 2** (`TECNICO`) | Joana Redes | `tecnico2@uea.edu.br` | `TEC002` | `Tecnico@123` | Local (`dev` / `data.sql`) |
| **Atendente** (`ATENDENTE`) | Ana Atendente | `atendente@uea.edu.br` | `ATD001` | `Atendente@123` | Docker (`prod`) e Local (`dev` / `data.sql`) |
| **Administrador** (`ADMIN`) | Administrador TI | `admin@uea.edu.br` | `ADM001` | `Admin@123` | Docker (`prod`) e Local (`dev` / `data.sql`) |
