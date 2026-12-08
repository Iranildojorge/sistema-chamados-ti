# Relatório de Implementação — Sistema de Abertura e Acompanhamento de Chamados de Suporte de TI

**Disciplina**: Análise e Projeto de Sistemas — UEA  
**Repositório**: Monorepositório `chamados-ti-api` (`backend/` + `frontend/`)  
**Protótipo Figma**: https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-82&t=6ZbkR697OffEZ3Tb-1  
**Especificações Spec Kit**: [specs/001-chamados-suporte-ti/](../specs/001-chamados-suporte-ti/) (Backend) e [specs/002-frontend-chamados-ti/](../specs/002-frontend-chamados-ti/) (Frontend)

---

## 1. Descrição Geral do Sistema (Problema e Solução)

### Problema
Em ambientes organizacionais, solicitações de suporte técnico (falhas de hardware, indisponibilidade de rede, problemas em impressoras ou sistemas internos) frequentemente são recebidas por meios informais — como atendimento verbal, telefone ou mensagens avulsas — sem registro padronizado. Esse cenário provoca perda de demandas, ausência de rastreabilidade, dificuldade para priorizar incidentes críticos pela equipe técnica, retrabalho por dupla atribuição e falta de visibilidade para o solicitante sobre o andamento do pedido.

### Solução Implementada
O sistema centraliza todo o ciclo de vida dos chamados de suporte de TI em uma arquitetura web full-stack composta por:
- **Backend (`backend/`)**: API RESTful em **Java 21** e **Spring Boot 3.5.16**, com segurança stateless via JWT (`HS256`), controle de acesso por papel (RBAC), máquina de estados rígida (`ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`), proteção contra dupla atribuição via lock pessimista, filtros dinâmicos paginados via JPA `Specification`, upload/download seguro de anexos (até 5 MB), histórico cronológico imutável, notificações automáticas orientadas a eventos (Observer) e exportação gerencial de indicadores em `PDF` e `CSV`.
- **Frontend (`frontend/`)**: Aplicação **Angular standalone** com Reactive Forms, roteamento lazy-loaded protegido por guards funcionais, armazenamento exclusivo do JWT em memória via Angular Signals, interceptors funcionais (`Bearer` e tratamento global `400/401/403/404/409`) e interface responsiva fiel às 5 telas do protótipo no Figma.
- **Infraestrutura (`docker-compose.yml`)**: Orquestração integrada com **PostgreSQL 16** (`db`), **API Spring Boot** (`backend`) e **Nginx** (`frontend`) fazendo fallback SPA e proxy reverso `/api/` para `backend:8080`.

---

## 2. Papéis e Histórias de Usuário (Critérios de Aceitação e Cenários BDD)

O sistema contempla **4 papéis de usuário** (`SOLICITANTE`, `ATENDENTE`, `TECNICO`, `ADMIN`) cobrindo integralmente as histórias `H1`–`H12` do documento base em **15 histórias de usuário de domínio/API** (`specs/001-chamados-suporte-ti/spec.md`) e **5 jornadas de interface** (`specs/002-frontend-chamados-ti/spec.md`).

### 2.1 Papéis do Sistema

| Papel | Responsabilidades Principais |
| :--- | :--- |
| **`SOLICITANTE`** | Autenticar-se, abrir chamados com anexos opcionais, acompanhar chamados e histórico, gerenciar notificações e confirmar solução (`CONCLUIDO`) ou reabrir com motivo obrigatório (`REABERTO`). |
| **`ATENDENTE`** | Abrir chamados no balcão/telefone em nome de solicitantes ativos, consultar a fila, complementar dados e classificar/encaminhar chamados exclusivamente enquanto `ABERTO`. |
| **`TECNICO`** | Visualizar fila priorizada (`ABERTO`/`REABERTO` sem responsável), assumir chamados sem dupla atribuição, acompanhar "Meus Atendimentos" e registrar diagnóstico e solução (`AGUARDANDO_CONFIRMACAO`). |
| **`ADMIN`** | Gerenciar usuários, equipes e categorias (com bloqueio `409` contra exclusão de categoria vinculada e opção de desativação), além de consultar indicadores e exportar relatórios `PDF` e `CSV`. |

### 2.2 Histórias de Usuário, Critérios de Aceitação e Cenários BDD

| ID | História (Como / Quero / Para) | Critérios de Aceitação Principais | Cenário BDD (*Given–When–Then*) |
| :--- | :--- | :--- | :--- |
| **US1 (Auth/RBAC)** | **Como** usuário, **quero** autenticar com e-mail ou matrícula e senha mantendo o JWT apenas em memória, **para** acessar apenas rotas e ações do meu papel. | Login via `POST /api/auth/login`; JWT mantido apenas em memória (sem `localStorage`/`sessionStorage`); bloqueio `401` (sem token/expirado) e `403` (papel/posse indevido); redirecionamento por perfil. | **Given** usuário `SOLICITANTE` autenticado **When** tenta acessar `/admin/relatorios` ou `POST /api/categorias` **Then** acesso é bloqueado com estado `403` sem vazar dados administrativos. |
| **US2 (H1 — Abrir Chamado)** | **Como** solicitante, **quero** abrir chamado com categoria ativa, prioridade, setor e anexo opcional, **para** receber suporte técnico com protocolo rastreável. | Validação de `titulo` (<= 150), `categoriaId` ativa, `setor` (<= 100), `prioridade`, `descricao`; protocolo único `CH-AAAAMMDD-NNNN`; status `ABERTO`; histórico inicial e notificação; anexos `PNG/JPG/JPEG/PDF/TXT` <= 5 MB. | **Given** solicitante autenticado com categoria ativa **When** submete formulário válido e anexa PNG <= 5 MB **Then** sistema cria chamado (`201`), gera protocolo único, envia anexo e dispara notificação. |
| **US3 (H2 — Acompanhar)** | **Como** solicitante, **quero** acompanhar meus chamados, anexos e histórico, **para** ter visibilidade total do andamento. | Escopo isolado ao `solicitanteId` autenticado; exibição de `ChamadoDetalheResponse`, anexos com download e linha do tempo cronológica; bloqueio `403` para chamado de terceiro. | **Given** chamado pertencente ao Solicitante A **When** Solicitante B consulta o ID ou protocolo **Then** sistema retorna `403 Forbidden` sem expor dados. |
| **US4 (H4 — Fila Técnica)** | **Como** técnico, **quero** visualizar a fila de chamados pendentes com filtros, **para** priorizar atendimentos críticos e mais antigos. | Exibe apenas `ABERTO` e `REABERTO` com `tecnico == null`, ordenados por `ALTA > MEDIA > BAIXA` e `dataAbertura ASC`, filtráveis por prioridade, categoria, setor e equipe. | **Given** chamados `BAIXA` e `ALTA` na fila **When** técnico consulta `GET /api/chamados/fila` **Then** chamados `ALTA` aparecem antes e ordenados do mais antigo ao mais recente. |
| **US5 (H5 — Assumir)** | **Como** técnico, **quero** assumir um chamado disponível da fila, **para** responsabilizar-me pelo atendimento sem conflito com outro técnico. | Somente `ABERTO`/`REABERTO` sem técnico; altera para `EM_ATENDIMENTO`; lock pessimista impede dupla atribuição retornando `409 Conflict` e recarregando a fila. | **Given** chamado disponível visualizado por dois técnicos **When** Técnico B tenta assumir após Técnico A já tê-lo assumido **Then** Técnico B recebe `409 Conflict` e a fila é atualizada. |
| **US6 (H6 — Solução)** | **Como** técnico responsável, **quero** registrar diagnóstico e solução aplicada, **para** submeter o atendimento à validação do solicitante. | Restrito ao técnico responsável em `EM_ATENDIMENTO`; `solucao` obrigatória (`400` se vazia); altera status para `AGUARDANDO_CONFIRMACAO`, grava histórico e notifica solicitante. | **Given** técnico responsável em `EM_ATENDIMENTO` **When** envia diagnóstico e solução preenchida **Then** status passa para `AGUARDANDO_CONFIRMACAO` e o solicitante é notificado. |
| **US7 (H3 — Confirmar/Reabrir)** | **Como** solicitante dono, **quero** confirmar a solução ou reabrir com motivo, **para** encerrar corretamente ou solicitar nova análise. | Disponível apenas em `AGUARDANDO_CONFIRMACAO` para o dono; confirmar → `CONCLUIDO` com `dataEncerramento`; reabrir exige `motivo` obrigatório → `REABERTO` limpando `tecnico`. | **Given** chamado em `AGUARDANDO_CONFIRMACAO` **When** solicitante informa motivo e clica em Reabrir **Then** status muda para `REABERTO`, técnico é desvinculado e chamado volta à fila. |
| **US8 (H7 — Balcão)** | **Como** atendente, **quero** cadastrar chamado em nome de um solicitante, **para** registrar pedidos recebidos por telefone ou balcão. | Busca de solicitantes por nome/matrícula com bloqueio visual de inativos (`ativo === false`); exige `solicitanteId` ou `matriculaSolicitante`; vincula atendente e solicitante em `ABERTO`. | **Given** atendente autenticado localizando `SOL001` ativo **When** preenche os dados e confirma **Then** chamado é criado (`201`) vinculado ao solicitante e ao atendente. |
| **US9 (H8 — Encaminhar)** | **Como** atendente, **quero** classificar e encaminhar chamado aberto para uma equipe, **para** agilizar a triagem antes da assunção técnica. | Permitido apenas em `ABERTO` (`409` em outro status); exige categoria ativa e prioridade; usa `equipeId` informada ou equipe padrão da categoria (`409` se ambas ausentes). | **Given** chamado em `ABERTO` **When** atendente seleciona categoria, prioridade e equipe e encaminha **Then** chamado atualiza equipe/prioridade, grava histórico e notifica a equipe. |
| **US10 (H9 — Atualizar Dados)** | **Como** atendente, **quero** editar dados de um chamado ainda `ABERTO`, **para** corrigir ou complementar informações antes do início do atendimento. | Edita `titulo`, `descricao`, `equipamento`, `setor`, `categoriaId`, `prioridade` somente em `ABERTO`; fora de `ABERTO` retorna `409 Conflict` e bloqueia formulários na UI. | **Given** chamado já em `EM_ATENDIMENTO` **When** atendente tenta salvar edição (`PUT`) **Then** API responde `409 Conflict` e interface recarrega estado bloqueando edições. |
| **US11 (Filtros Dinâmicos)** | **Como** usuário autorizado, **quero** filtrar chamados combinando critérios com paginação, **para** localizar demandas rapidamente. | Filtros combináveis (`status`, `prioridade`, `setor`, `categoriaId`, `tecnicoId`, `equipeId`, `dataInicio`, `dataFim`, `protocolo`, `termo`), `page=0, size=20`; `dataInicio > dataFim` → `400`. | **Given** filtros com `status=ABERTO` e `prioridade=ALTA` **When** solicitante aplica a busca **Then** página retorna apenas seus próprios chamados compatíveis. |
| **US12 (Notificações Observer)** | **Como** usuário, **quero** receber e gerenciar notificações automáticas, **para** acompanhar mudanças de status sem consultas manuais constantes. | Cada mudança de status publica `ChamadoStatusAlteradoEvent`, gerando `Notificacao` (`lida = false`); listagem paginada, filtro `apenasNaoLidas`, marcar individual/todas e isolamento por destinatário (`403`). | **Given** usuário com notificações não lidas **When** marca uma como lida (`PATCH /lida`) **Then** `lida` passa a `true` e o contador na sidebar é decrementado. |
| **US13 (H10 — Usuários/Equipes)** | **Como** administrador, **quero** gerenciar usuários e equipes, **para** controlar acessos e estrutura de atendimento. | CRUD de equipes (`nome`, `setor`, `ativa`) e usuários com campos condicionais por papel; unicidade matrícula/e-mail (`409`); restrito a `ADMIN`. | **Given** `ADMIN` tentando cadastrar usuário com matrícula existente **When** submete **Then** API retorna `409 Conflict` e UI preserva os campos digitados. |
| **US14 (H11 — Categorias)** | **Como** administrador, **quero** gerenciar categorias protegendo o histórico, **para** evitar perda de dados em chamados antigos. | CRUD com equipe padrão ativa; `DELETE` retorna `409` se houver chamado vinculado; UI exibe alerta e oferece botão direto **"Desativar Categoria"**. | **Given** categoria `Hardware` vinculada a chamados **When** `ADMIN` confirma exclusão **Then** API retorna `409` e UI oferece desativação imediata preservando histórico. |
| **US15 (H12 — Relatórios)** | **Como** administrador, **quero** consultar KPIs e exportar relatórios `PDF` e `CSV`, **para** monitorar eficiência e recorrências. | KPIs (`totalChamados`, `concluidos`, `pendentes`, `totalReaberturas`, `taxaReaberturaPercentual`, `tempoMedioAtendimentoMinutos`), distribuições e exportação binária `PDF`/`CSV`; bloqueio de `dataInicio > dataFim`. | **Given** `ADMIN` com período válido **When** consulta indicadores e clica em Exportar PDF/CSV **Then** KPIs são exibidos e arquivos válidos são baixados. |

---

## 3. Requisitos Funcionais e Não Funcionais

### 3.1 Requisitos Funcionais (Rastreabilidade com Histórias)

| Código | Requisito Funcional (Backend + Frontend) | Histórias Vinculadas |
| :--- | :--- | :--- |
| **FR-001 / FR-002 / FR-003** | Autenticação JWT (`POST /api/auth/login`), sessão exclusiva em memória no frontend (`AuthService`), RBAC para 4 papéis e isolamento de posse por solicitante. | `US1`, `US3 (H2)` |
| **FR-004 / FR-005 / FR-014** | Máquina de estados restrita (`ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`) e prioridades (`BAIXA`, `MEDIA`, `ALTA`), rejeitando transições inválidas. | `US2`–`US10` |
| **FR-006 / FR-007** | Abertura pelo `SOLICITANTE` com protocolo `CH-AAAAMMDD-NNNN`, histórico inicial e upload/download de anexos (`PNG/JPG/JPEG/PDF/TXT` <= 5 MB). | `US2 (H1)` |
| **FR-008 / FR-009** | Balcão do `ATENDENTE`: busca de solicitantes, abertura em nome de terceiro, edição (`PUT`) e classificação/encaminhamento (`PATCH /encaminhar`) apenas em `ABERTO`. | `US8 (H7)`, `US9 (H8)`, `US10 (H9)` |
| **FR-010 / FR-011 / FR-012** | Fila priorizada do `TECNICO`, assunção concorrente atômica (`409` em dupla atribuição), listagem "Meus Atendimentos" e registro de diagnóstico + solução obrigatória. | `US4 (H4)`, `US5 (H5)`, `US6 (H6)` |
| **FR-013** | Confirmação de solução (`CONCLUIDO`) ou reabertura com motivo obrigatório (`REABERTO` sem técnico) exclusiva ao `SOLICITANTE` dono em `AGUARDANDO_CONFIRMACAO`. | `US7 (H3)` |
| **FR-015 / FR-016 / FR-017** | Histórico cronológico imutável (`HistoricoChamado`), disparo de evento Observer (`ChamadoStatusAlteradoEvent`) gerando `Notificacao` e marcação de leitura individual/em lote. | `US12` (+ transversal) |
| **FR-018 / FR-019** | Filtros dinâmicos combináveis (`ChamadoSpecification`) com paginação no banco (`page=0, size=20`) e validação `dataInicio <= dataFim`. | `US11`, `US15 (H12)` |
| **FR-020 / FR-021 / FR-022** | CRUD administrativo de usuários, equipes e categorias (`ADMIN`), com bloqueio `409` na exclusão de categoria vinculada e fluxo direto de desativação lógica. | `US13 (H10)`, `US14 (H11)` |
| **FR-023** | Painel gerencial de indicadores e exportação de relatórios filtrados em `PDF` e `CSV`. | `US15 (H12)` |

### 3.2 Requisitos Não Funcionais e Forma de Verificação

| Categoria | Requisito Não Funcional | Forma de Verificação Objetiva |
| :--- | :--- | :--- |
| **Segurança (Auth/RBAC)** | JWT HS256 stateless com BCrypt no backend; no frontend, token e sessão armazenados exclusivamente em memória (`Signals`), sem `localStorage`/`sessionStorage`, e proteção de rotas/endpoints por papel. | Testes integrados [SecurityRbacIntegrationTest.java](../backend/src/test/java/br/edu/uea/chamados/security/SecurityRbacIntegrationTest.java) (`401`/`403`) e testes unitários [auth.service.spec.ts](../frontend/src/app/core/auth/auth.service.spec.ts) validando `localStorage.length === 0` e `sessionStorage.length === 0`. |
| **Concorrência** | Zero dupla atribuição na assunção de chamados por técnicos simultâneos (`@Lock(LockModeType.PESSIMISTIC_WRITE)` + `@Version`). | Teste multi-thread com `CountDownLatch` em [ChamadoServiceAndObserverTest.java](../backend/src/test/java/br/edu/uea/chamados/service/ChamadoServiceAndObserverTest.java) e teste de tratamento `409` em [fila-atendimento-page.component.spec.ts](../frontend/src/app/features/operacao/fila-atendimento-page.component.spec.ts). |
| **Desempenho & Escalabilidade** | Consultas dinâmicas e fila executadas integralmente no banco via JPA `Specification` e paginação (`page=0, size=20`, máx. `100`), com índices compostos em `chamados` e `notificacoes`. | Testes de paginação e `Specification` em [ChamadoControllerIntegrationTest.java](../backend/src/test/java/br/edu/uea/chamados/controller/ChamadoControllerIntegrationTest.java). |
| **Integridade de Dados (JPA)** | `UUID` em todas as entidades, `@Enumerated(EnumType.STRING)`, `@ManyToOne(fetch = FetchType.LAZY)` sem `CascadeType.REMOVE`, proibição de `@Data` em entidades e proteção contra exclusão de categoria vinculada. | Testes `@DataJpaTest` em [DomainRepositoryTest.java](../backend/src/test/java/br/edu/uea/chamados/domain/DomainRepositoryTest.java) e teste de `409` em [AdminAndRelatorioServiceTest.java](../backend/src/test/java/br/edu/uea/chamados/service/AdminAndRelatorioServiceTest.java). |
| **Usabilidade & Contrato HTTP** | Estados explícitos de loading, lista vazia e erro recuperável em todas as telas; mapeamento de `ApiErrorResponse` (`400` `fieldErrors`, `401`, `403`, `404`, `409`). | Testes de componentes Angular (`npm test -- --watch=false` — 22 testes em 6 arquivos) e build de produção (`ng build`). |
| **Portabilidade & Implantação** | Execução reprodutível via Docker Compose (`db` PostgreSQL 16 + `backend` Spring Boot + `frontend` Nginx) com healthchecks e volumes persistentes (`pgdata`, `anexos_data`). | `docker compose config`, `docker compose up -d --build`, `docker compose ps` (`healthy` nos 3 containers) e validação HTTP/proxy em `http://localhost:4200`. |

---

## 4. Modelo de Domínio e Diagrama de Classes UML

- **Diagrama original de referência**: [docs/model-diagram.png](model-diagram.png)

O modelo de domínio utiliza herança `JOINED` para `Usuario` (`Solicitante`, `Tecnico`, `Atendente`, `Administrador`), identificadores `UUID`, enums persistidos como `STRING` e relacionamentos `LAZY` sem remoção em cascata:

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

---

## 5. Lista de Tarefas Geradas pelo Spec Kit Associadas às Funcionalidades

### 5.1 Backend — [specs/001-chamados-suporte-ti/tasks.md](../specs/001-chamados-suporte-ti/tasks.md)

| Fase | Tarefas | Funcionalidades Entregues |
| :--- | :--- | :--- |
| **Fase 1: Domínio e Repositories** | `T001`–`T016` | Setup Maven/Spring Boot `3.5.16`, enums `STRING`, 11 entidades JPA (`Usuario`, subclasses `JOINED`, `Equipe`, `Categoria`, `Chamado`, `HistoricoChamado`, `Anexo`, `Notificacao`), repositories (`ChamadoRepository.findByIdForUpdate`) e testes `@DataJpaTest`. |
| **Fase 2: Serviços, Regras e Observer** | `T017`–`T030` | Exceções de domínio, `ChamadoStatusAlteradoEvent` + listeners `HistoricoChamadoListener` e `NotificacaoChamadoListener`, `ProtocoloGeneratorService`, `ChamadoService` (máquina de estados e concorrência), `AnexoService`, `NotificacaoService`, `EquipeService`, `UsuarioService`, `CategoriaService` (proteção `409`), `RelatorioService` (`PDF`/`CSV`) e testes unitários/concorrentes (`CountDownLatch`). |
| **Fase 3: DTOs, Controllers e Filtros** | `T031`–`T040` | DTOs Java `record`, `ChamadoSpecification` (filtros dinâmicos + fila ordenada), `GlobalExceptionHandler` (`ApiErrorResponse`), controllers REST `/api/*` e testes MockMvc `ChamadoControllerIntegrationTest`. |
| **Fase 4: Segurança JWT e RBAC** | `T041`–`T046` | `JwtTokenService` (`HS256`), `SecurityConfig` stateless, `CustomUserDetailsService`, `@PreAuthorize` em todos os controllers, `AuthController` (`/api/auth/login` e `/me`) e `SecurityRbacIntegrationTest`. |
| **Fase 5: Swagger/OpenAPI e Dados `dev`** | `T047`–`T051` | `OpenApiConfig` (`bearerAuth`), anotações Swagger, `application-dev.properties`, `data.sql` com os 4 papéis e testes E2E `ChamadosEndToEndTest`. |
| **Fase 6: PostgreSQL e Docker** | `T052`–`T056` | `application-prod.properties`, `ProdSeedInitializer`, `Dockerfile` multi-stage, `docker-compose.yml` e `.env.example`. |

### 5.2 Frontend & Monorepositório — [specs/002-frontend-chamados-ti/tasks.md](../specs/002-frontend-chamados-ti/tasks.md)

| Fase | Tarefas | Funcionalidades Entregues |
| :--- | :--- | :--- |
| **Fase 1: Monorepo, Base Angular & Auth (`US1`)** | `T001`–`T019` | Reorganização `backend/` via `git mv`, criação de `frontend/` (`--skip-git`), `proxy.conf.json`, tokens Figma, componentes compartilhados, `AuthService` em memória (`Signals`), `authInterceptor` (`Bearer`), `errorInterceptor`, `authGuard`/`roleGuard`/`guestGuard`, `ShellLayoutComponent`, `LoginPageComponent`, páginas `403`/`404` e testes unitários. |
| **Fase 2: Portal do Solicitante (`US2`)** | `T020`–`T029` | Modelos/serviços (`ChamadoApiService`, `AnexoApiService`, `NotificacaoApiService`, `CategoriaApiService`), `file-validator.ts`, `MeusChamadosPageComponent`, `AbrirChamadoPageComponent`, `ChamadoDetalhePageComponent` (histórico, anexos, confirmar/reabrir), `NotificacoesPageComponent` (com contador reativo na sidebar) e testes unitários. |
| **Fase 3: Técnico & Atendente (`US3` & `US4`)** | `T030`–`T038` | `UsuarioApiService`, `EquipeApiService`, `FilaAtendimentoPageComponent` (assunção `409` com recarga automática), `MeusAtendimentosPageComponent`, registro de diagnóstico/solução no detalhe, `AbrirBalcaoPageComponent` (bloqueio de solicitante inativo) e `EncaminharEditarChamadoComponent` (bloqueado fora de `ABERTO`). |
| **Fase 4: Administração & Relatórios (`US5`)** | `T039`–`T046` | `AdminApiService`, `RelatorioApiService`, `CategoriasAdminPageComponent` (proteção `409` oferecendo **"Desativar Categoria"**), `EquipesAdminPageComponent`, `UsuariosAdminPageComponent` (campos condicionais por papel), `RelatoriosAdminPageComponent` (KPIs, validação `dataInicio <= dataFim` e exportação `PDF`/`CSV`) e testes unitários. |
| **Fase 5: Docker Nginx + Compose Integrado** | `T047`–`T051` | `frontend/nginx.conf` (proxy `/api/` e fallback SPA), `frontend/Dockerfile` multi-stage, `docker-compose.yml` com os 3 serviços (`db`, `backend`, `frontend`), `.env.example`, `README.md` e validação integral em containers. |

---

## 6. Decisões de Projeto e Justificativas

1. **Monorepositório simétrico (`backend/` + `frontend/`)**: mantém histórico Git único (`.git/` na raiz), preserva os artefatos do Spec Kit (`.specify/`, `specs/`, `docs/`) e simplifica a orquestração única via `docker-compose.yml`.
2. **Backend em Java 21 + Spring Boot 3.5.16**: tipagem forte com Java `record`s para DTOs e eventos, maturidade transacional (`@Transactional`), suporte nativo a `@Lock(PESSIMISTIC_WRITE)` e `Specification`, além de integração direta com Spring Security OAuth2 Resource Server (`HS256`) e OpenPDF (`3.0.5`).
3. **Escolha do Angular (Standalone Components, Signals, Reactive Forms e Guards/Interceptors Funcionais)**:
   - **Reactive Forms** oferecem validação síncrona/reativa aderente aos limites das anotações Jakarta Bean Validation e facilitam o mapeamento de `fieldErrors` do backend diretamente para os controles (`form-error-mapper.ts`).
   - **Angular Signals** em `AuthService` permitem manter o `accessToken` JWT e a sessão **exclusivamente em memória** (atendendo ao requisito de segurança contra persistência em `localStorage`/`sessionStorage`) com propagação reativa imediata para o `ShellLayoutComponent` e o contador de notificações.
   - **Guards e interceptors funcionais** (`authGuard`, `roleGuard`, `guestGuard`, `authInterceptor`, `errorInterceptor`) acoplados ao `provideRouter` com lazy loading reduzem boilerplate de `NgModule` e centralizam injeção de `Bearer` e tratamento global `401/403/400/404/409`.
4. **Alinhamento ao Protótipo Figma**: toda a hierarquia de telas (`Login`, `Meus Chamados`, `Abrir Chamado & Confirmar Solução`, `Fila de Atendimento` e `Painel Admin & Relatórios`), paleta (`#2563EB`, `#0F172A`, `#F8FAFC`, badges semânticos) e menus contextuais por perfil derivam diretamente do protótipo: https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-82&t=6ZbkR697OffEZ3Tb-1.
5. **Proxy transparente `/api/`**: o uso de caminhos relativos `/api/*` no Angular permite operar sem alterações de CORS em desenvolvimento (`frontend/proxy.conf.json` → `http://localhost:8080`) e em produção (`frontend/nginx.conf` → `http://backend:8080/api/`, com `client_max_body_size 10m` para suportar anexos de até 5 MB).

---

## 7. Padrões Adotados com Trechos Reais do Código

### 7.1 Padrão Repository (`JpaRepository`, `JpaSpecificationExecutor` e Lock Pessimista)

Em [ChamadoRepository.java](../backend/src/main/java/br/edu/uea/chamados/repository/ChamadoRepository.java#L15-L30), o repositório combina consultas com `@EntityGraph`, checagem referencial para proteção de categorias (`existsByCategoriaId`) e lock pessimista contra dupla atribuição:

```java
public interface ChamadoRepository extends JpaRepository<Chamado, UUID>, JpaSpecificationExecutor<Chamado> {

    @EntityGraph(attributePaths = {"solicitante", "tecnico", "atendente", "categoria", "equipe"})
    Optional<Chamado> findWithDetailsById(UUID id);

    boolean existsByCategoriaId(UUID categoriaId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Chamado c where c.id = :id")
    Optional<Chamado> findByIdForUpdate(@Param("id") UUID id);
}
```

### 7.2 Padrão Service (Regras Transacionais e Máquina de Estados)

Em [ChamadoService.java](../backend/src/main/java/br/edu/uea/chamados/service/ChamadoService.java#L295-L339), a camada de serviço encapsula a regra de negócio da assunção concorrente e publica o evento de domínio:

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

### 7.3 Padrão DTO (Java `record`s + `DtoMapper` + Espelho TypeScript)

As entradas e saídas da API isolam as entidades JPA por meio de `record`s imutáveis com Bean Validation ([AbrirChamadoRequest.java](../backend/src/main/java/br/edu/uea/chamados/dto/chamado/AbrirChamadoRequest.java#L10-L30)) e conversão centralizada em [DtoMapper.java](../backend/src/main/java/br/edu/uea/chamados/dto/DtoMapper.java#L29-L47):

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

### 7.4 Padrão Observer (`ApplicationEventPublisher` + `@EventListener`)

Toda transição relevante publica [ChamadoStatusAlteradoEvent.java](../backend/src/main/java/br/edu/uea/chamados/event/ChamadoStatusAlteradoEvent.java#L9-L23), consumido de forma desacoplada por [HistoricoChamadoListener.java](../backend/src/main/java/br/edu/uea/chamados/event/HistoricoChamadoListener.java#L24-L40) e [NotificacaoChamadoListener.java](../backend/src/main/java/br/edu/uea/chamados/event/NotificacaoChamadoListener.java#L31-L49):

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

No frontend, o padrão interceptor funcional em [auth.interceptor.ts](../frontend/src/app/core/interceptors/auth.interceptor.ts#L5-L23) desacopla o envio do token em memória das camadas de serviço e componentes.

---

## 8. Desafios Enfrentados, Soluções Adotadas e Uso/Revisão de Código com IA

### 8.1 Principais Desafios e Soluções

1. **Divergência de prefixo e regras reais entre rascunho de documentação e API implementada**:
   - *Problema*: rascunhos iniciais citavam `/api/v1/...`, enquanto os controllers Java reais expõem `/api/...` (`/api/auth`, `/api/chamados`, `/api/categorias`, etc.). Além disso, `UsuarioService.listar` restringe a consulta do `ATENDENTE` ao repositório de `Solicitante` ignorando o filtro `ativo`, e `ChamadoSpecification` trata `termo` (título/descrição) separado de `protocolo` (match exato).
   - *Solução*: inspeção prévia direta de todos os controllers/services na fase de pesquisa, mantendo a API intacta, implementando campos distintos de `termo` e `protocolo` em `MeusChamadosPageComponent` e exibindo alerta + bloqueio visual para solicitantes com `ativo === false` em `AbrirBalcaoPageComponent`.
2. **Saída do builder Angular no `Dockerfile` e `HEALTHCHECK` IPv6 no Nginx Alpine**:
   - *Problema*: o builder `@angular/build:application` (Angular 22) gera os arquivos estáticos em `dist/frontend/browser` (e não diretamente em `dist/frontend`), e imagens Alpine com Nginx ouvindo apenas IPv4 podem falhar healthchecks que resolvem `localhost` para `::1`.
   - *Solução*: conferência do diretório gerado antes de escrever [frontend/Dockerfile](../frontend/Dockerfile) (`COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html`), inclusão de `listen [::]:80;` em [frontend/nginx.conf](../frontend/nginx.conf) e healthcheck explícito em `127.0.0.1` via `wget`.
3. **Execução de testes no Windows com PowerShell restrito e Vitest/TestBed**:
   - *Problema*: a política padrão de scripts do PowerShell bloqueava `npm.ps1`, e testes com `TestBed.overrideProvider` após `TestBed.inject(...)` falhavam com `Cannot override provider when the test module has already been instantiated`.
   - *Solução*: uso de `npm.cmd` nas execuções automatizadas e substituição de `overrideProvider` por um `BehaviorSubject` compartilhado no `ActivatedRoute` configurado no `beforeEach` das suítes de teste.

### 8.2 Exemplo Real de Revisão de Código Gerado com Apoio de IA

Durante a implementação assistida da Fase 4 em [categorias-admin-page.component.ts](../frontend/src/app/features/admin/categorias-admin-page.component.ts), o código gerado inicialmente utilizava concatenação com aspas escapadas dentro do template inline do diálogo de confirmação:

```html
<!-- Versão inicial com erro de compilação NG5002 -->
<app-confirm-dialog
  [message]="'Deseja excluir a categoria \"' + (pendingDelete()?.nome ?? '') + '\"?'"
/>
```

Ao executar a verificação automatizada (`ng test --watch=false`), o compilador Angular acusou erro **`NG5002: Opening tag "app-confirm-dialog" not terminated`** porque o escape `\"` dentro de um template literal TypeScript é resolvido pelo JS antes do parser HTML do Angular, quebrando o delimitador do atributo.

**Correção aplicada após revisão**: extração da mensagem para uma propriedade `computed()` tipada na classe do componente:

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

Após a refatoração, todos os **6 arquivos de teste (`22` testes)** e o `ng build` passaram sem erros nem avisos.

---

## 9. Instruções de Execução Local e com Docker Compose

### 9.1 Execução Completa com Docker Compose (`db` + `backend` + `frontend`)

Na raiz do repositório (`chamados-ti-api/`):

```powershell
# Subir PostgreSQL 16, Backend Spring Boot (prod) e Frontend Angular + Nginx
docker compose up -d --build

# Confirmar status healthy dos 3 containers
docker compose ps
```

- **Frontend (Nginx)**: `http://localhost:4200` (proxy `/api/` → `http://backend:8080/api/`)
- **Backend / Swagger**: `http://localhost:8080` e `http://localhost:8080/swagger-ui/index.html`
- **Credenciais iniciais (`prod`)**: `admin@uea.edu.br` (`Admin@123`), `atendente@uea.edu.br` (`Atendente@123`), `tecnico1@uea.edu.br` (`Tecnico@123`) e `solicitante1@uea.edu.br` (`Solicitante@123`).

Para encerrar preservando os dados em `pgdata` e `anexos_data`:

```powershell
docker compose down
```

### 9.2 Execução Local em Desenvolvimento (H2 + Angular Proxy)

Terminal 1 — Backend (`dev` com H2 e `data.sql`):

```powershell
cd backend
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

Terminal 2 — Frontend (`ng serve` na porta `4200` com proxy `/api/**` → `8080`):

```powershell
cd frontend
npm install
npm test -- --watch=false
npm run build
npm start
```
