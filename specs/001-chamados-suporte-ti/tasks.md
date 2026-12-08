# Tasks: API de Abertura e Acompanhamento de Chamados de Suporte de TI

**Input**: Design documents from `specs/001-chamados-suporte-ti/`  
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [rest-api-contracts.md](contracts/rest-api-contracts.md), [openapi.yaml](contracts/openapi.yaml), [quickstart.md](quickstart.md)

**Organization**: Dividido exatamente nas **6 fases** definidas em [plan.md](plan.md), com vinculação explícita às histórias de usuário (`US1`–`US15` / `H1`–`H12`) e **verificação objetiva** executável ao final de cada fase.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Pode ser executada em paralelo (arquivos distintos, sem dependência de tarefa incompleta na mesma etapa)
- **[US#]**: Vínculo direto à História de Usuário em [spec.md](spec.md) (`US1`–`US15`, com referência `H1`–`H12` quando aplicável)
- Todos os caminhos são relativos à raiz do repositório (`chamados-ti-api/`), preservando `.specify/`, `.agents/`, `specs/` e `docs/`

---

## Fase 1: Domínio e Repositories

**Objetivo**: Inicializar o projeto Spring Boot `3.5.16` + Java 21 + Maven Wrapper na raiz do repositório e implementar todas as entidades JPA (`UUID`, `EnumType.STRING`, `@ManyToOne(fetch = FetchType.LAZY)` sem `CascadeType.REMOVE`, sem `@Data`) e repositories.  
**Histórias Vinculadas**: `US1`, `US2 (H1)`, `US3 (H2)`, `US4 (H4)`, `US5 (H5)`, `US6 (H6)`, `US7 (H3)`, `US8 (H7)`, `US9 (H8)`, `US10 (H9)`, `US12`, `US13 (H10)`, `US14 (H11)`.

- [X] T001 Configurar Maven Wrapper (`.mvn/wrapper/maven-wrapper.properties`, `mvnw`, `mvnw.cmd`) e `.gitignore` (ignorando `target/`, `uploads/`, `.env`, `.idea/`, `*.iml`) na raiz do repositório preservando `.specify/`, `.agents/`, `specs/` e `docs/`
- [X] T002 Criar `pom.xml` com `spring-boot-starter-parent:3.5.16`, `java.version=21` e dependências `spring-boot-starter-web`, `spring-boot-starter-data-jpa`, `spring-boot-starter-validation`, `spring-boot-starter-security`, `spring-boot-starter-oauth2-resource-server`, `org.projectlombok:lombok`, `com.h2database:h2`, `org.postgresql:postgresql`, `org.springdoc:springdoc-openapi-starter-webmvc-ui:2.10.1`, `com.github.librepdf:openpdf:3.0.5`, `spring-boot-starter-test` e `spring-security-test`
- [X] T003 Criar classe principal `src/main/java/br/edu/uea/chamados/ChamadosTiApiApplication.java`, configuração comum `src/main/resources/application.properties` (paginação padrão `page=0, size=20`, multipart `max-file-size=5MB`, `open-in-view=false`), `src/main/resources/application-dev.properties` (H2) e perfil de testes `src/test/resources/application-test.properties` (H2 `MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE`, `ddl-auto=create-drop`)
- [X] T004 [P] Criar enums persistidos como `STRING` (`StatusChamado`: `ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`; `Prioridade`: `BAIXA`, `MEDIA`, `ALTA`; `Papel`: `SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`; `AcaoHistorico`: `ABERTURA`, `ATUALIZACAO_DADOS`, `ENCAMINHAMENTO`, `ASSUNCAO`, `REGISTRO_SOLUCAO`, `CONFIRMACAO_RESOLUCAO`, `REABERTURA`, `ANEXO_ADICIONADO`) em `src/main/java/br/edu/uea/chamados/domain/enums/`
- [X] T005 [P] [US13] Criar entidade `Equipe` (`equipes`: `UUID id`, `nome` `VARCHAR(100) NOT NULL UNIQUE`, `setor` `VARCHAR(100) NOT NULL`, `ativa` `BOOLEAN NOT NULL default true`, `criadoEm` `TIMESTAMP NOT NULL`, `atualizadoEm` `TIMESTAMP NOT NULL`; sem `@Data`) em `src/main/java/br/edu/uea/chamados/domain/model/Equipe.java`
- [X] T006 [P] [US1] Criar entidade base abstrata `Usuario` (`usuarios`, `@Inheritance(strategy = InheritanceType.JOINED)`: `UUID id`, `nome` `VARCHAR(120) NOT NULL`, `matricula` `VARCHAR(40) NOT NULL UNIQUE`, `email` `VARCHAR(150) NOT NULL UNIQUE`, `senhaHash` `VARCHAR(255) NOT NULL`, `papel` `@Enumerated(EnumType.STRING) VARCHAR(30) NOT NULL`, `ativo` `BOOLEAN NOT NULL default true`, `criadoEm` `TIMESTAMP NOT NULL`, `atualizadoEm` `TIMESTAMP NOT NULL`; sem `@Data`, `equals`/`hashCode` seguro por `id`) em `src/main/java/br/edu/uea/chamados/domain/model/Usuario.java`
- [X] T007 [P] [US13] Criar subclasses concretas de `Usuario` (`JOINED`, sem `@Data`): `Solicitante` (`solicitantes`: `setor` `VARCHAR(100) NOT NULL`, `contato` `VARCHAR(60)`), `Tecnico` (`tecnicos`: `especialidade` `VARCHAR(120) NOT NULL`, `@ManyToOne(fetch = FetchType.LAZY, optional = false) Equipe equipe` sem `CascadeType.REMOVE`), `Atendente` (`atendentes`: `ramal` `VARCHAR(30)`) e `Administrador` (`administradores`) em `src/main/java/br/edu/uea/chamados/domain/model/`
- [X] T008 [P] [US14] Criar entidade `Categoria` (`categorias`: `UUID id`, `nome` `VARCHAR(100) NOT NULL UNIQUE`, `ativa` `BOOLEAN NOT NULL default true`, `@ManyToOne(fetch = FetchType.LAZY) Equipe equipeResponsavel` sem `CascadeType.REMOVE`, `criadoEm` `TIMESTAMP NOT NULL`, `atualizadoEm` `TIMESTAMP NOT NULL`; sem `@Data`) em `src/main/java/br/edu/uea/chamados/domain/model/Categoria.java`
- [X] T009 [US2] Criar entidade central `Chamado` (`chamados`: `UUID id`, `protocolo` `VARCHAR(30) NOT NULL UNIQUE`, `titulo` `VARCHAR(150) NOT NULL`, `descricao` `TEXT NOT NULL`, `equipamento` `VARCHAR(120)`, `setor` `VARCHAR(100) NOT NULL`, `dataAbertura` `TIMESTAMP NOT NULL`, `dataEncerramento` `TIMESTAMP`, `prioridade` `@Enumerated(EnumType.STRING) VARCHAR(20) NOT NULL`, `status` `@Enumerated(EnumType.STRING) VARCHAR(30) NOT NULL`, `diagnostico` `TEXT`, `solucao` `TEXT`, `@ManyToOne(fetch = FetchType.LAZY)` sem `CascadeType.REMOVE` para `solicitante` [not null], `tecnico`, `atendente`, `categoria` [not null] e `equipe`, `@Version Long version`, índices de `data-model.md`; sem `@Data`) em `src/main/java/br/edu/uea/chamados/domain/model/Chamado.java`
- [X] T010 [P] [US3] Criar entidade `HistoricoChamado` (`historico_chamados`: `UUID id`, `@ManyToOne(fetch = FetchType.LAZY, optional = false) Chamado chamado`, `@ManyToOne(fetch = FetchType.LAZY, optional = false) Usuario autor`, `dataHora` `TIMESTAMP NOT NULL`, `acao` `@Enumerated(EnumType.STRING) VARCHAR(40) NOT NULL`, `statusAnterior` `@Enumerated(EnumType.STRING) VARCHAR(30)`, `statusNovo` `@Enumerated(EnumType.STRING) VARCHAR(30)`, `observacao` `TEXT`; sem `CascadeType.REMOVE` e sem `@Data`) em `src/main/java/br/edu/uea/chamados/domain/model/HistoricoChamado.java`
- [X] T011 [P] [US2] Criar entidade `Anexo` (`anexos`: `UUID id`, `@ManyToOne(fetch = FetchType.LAZY, optional = false) Chamado chamado`, `@ManyToOne(fetch = FetchType.LAZY, optional = false) Usuario enviadoPor`, `nomeArquivo` `VARCHAR(255) NOT NULL`, `tipoConteudo` `VARCHAR(100) NOT NULL`, `tamanhoBytes` `BIGINT NOT NULL`, `caminhoArmazenamento` `VARCHAR(500) NOT NULL`, `dataEnvio` `TIMESTAMP NOT NULL`; sem `CascadeType.REMOVE` e sem `@Data`) em `src/main/java/br/edu/uea/chamados/domain/model/Anexo.java`
- [X] T012 [P] [US12] Criar entidade `Notificacao` (`notificacoes`: `UUID id`, `@ManyToOne(fetch = FetchType.LAZY, optional = false) Chamado chamado`, `@ManyToOne(fetch = FetchType.LAZY, optional = false) Usuario destinatario`, `mensagem` `VARCHAR(500) NOT NULL`, `dataEnvio` `TIMESTAMP NOT NULL`, `lida` `BOOLEAN NOT NULL default false`, índice `idx_notificacao_destinatario_lida`; sem `CascadeType.REMOVE` e sem `@Data`) em `src/main/java/br/edu/uea/chamados/domain/model/Notificacao.java`
- [X] T013 [P] [US13] Criar `UsuarioRepository` (`findByEmailIgnoreCaseOrMatriculaIgnoreCase`, `existsByEmailIgnoreCase`, `existsByMatriculaIgnoreCase`), `SolicitanteRepository` (busca por matrícula/nome), `TecnicoRepository` (`findByEquipeIdAndAtivoTrue`, `findByAtivoTrue`), `AtendenteRepository`, `EquipeRepository` (`existsByNomeIgnoreCase`) e `CategoriaRepository` (`existsByNomeIgnoreCase`, `findByAtivaTrueOrderByNomeAsc`) em `src/main/java/br/edu/uea/chamados/repository/`
- [X] T014 [P] [US5] Criar `ChamadoRepository` (`extends JpaRepository<Chamado, UUID>, JpaSpecificationExecutor<Chamado>`) com `findByProtocolo`, `existsByProtocolo`, `existsByCategoriaId` e `@Lock(LockModeType.PESSIMISTIC_WRITE)` em `findByIdForUpdate(UUID id)` em `src/main/java/br/edu/uea/chamados/repository/ChamadoRepository.java`
- [X] T015 [P] [US3] Criar `HistoricoChamadoRepository` (`findByChamadoIdOrderByDataHoraAsc`), `AnexoRepository` (`findByChamadoIdOrderByDataEnvioAsc`, `findByIdAndChamadoId`) e `NotificacaoRepository` (`findByDestinatarioIdOrderByDataEnvioDesc`, `findByDestinatarioIdAndLidaFalseOrderByDataEnvioDesc`, atualização em lote para marcar todas como lidas) em `src/main/java/br/edu/uea/chamados/repository/`
- [X] T016 Criar testes `@DataJpaTest` verificando criação do schema em H2 (`MODE=PostgreSQL`), herança `JOINED`, `UUID` gerado automaticamente, persistência `STRING` dos enums, `findByIdForUpdate` e `existsByCategoriaId` em `src/test/java/br/edu/uea/chamados/domain/DomainRepositoryTest.java`

**Verificação Objetiva — Fase 1**:
- Executar `.\mvnw.cmd test -Dtest=DomainRepositoryTest` com 100% de aprovação (exit code `0`).
- Confirmar por inspeção estática que: (a) nenhuma classe em `domain/model/` usa `@Data`, (b) todos os `@Id` são `UUID`, (c) todos os `@Enumerated` são `EnumType.STRING`, (d) todos os `@ManyToOne` declaram `fetch = FetchType.LAZY` sem `CascadeType.REMOVE` ou `CascadeType.ALL`, e (e) `.specify/`, `.agents/`, `specs/` e `docs/` permanecem intactos.

---

## Fase 2: Serviços, Regras de Negócio e Observer

**Objetivo**: Implementar todas as regras de negócio (`FR-004`–`FR-023`), a máquina de estados do chamado, proteção contra dupla atribuição, padrão Observer (`ApplicationEventPublisher` + `@EventListener`) gerando `Notificacao` e os serviços de anexos, cadastros e relatórios (`PDF`/`CSV`).  
**Histórias Vinculadas**: `US2 (H1)`, `US3 (H2)`, `US4 (H4)`, `US5 (H5)`, `US6 (H6)`, `US7 (H3)`, `US8 (H7)`, `US9 (H8)`, `US10 (H9)`, `US11`, `US12`, `US13 (H10)`, `US14 (H11)`, `US15 (H12)`.

- [X] T017 [P] Criar exceções de domínio (`BusinessValidationException` → 400, `UnauthorizedException` → 401, `ForbiddenOperationException` → 403, `ResourceNotFoundException` → 404, `BusinessConflictException` → 409) em `src/main/java/br/edu/uea/chamados/exception/`
- [X] T018 [P] [US12] Criar evento de domínio `ChamadoStatusAlteradoEvent` (`record` com `chamadoId`, `protocolo`, `acao` [`AcaoHistorico`], `statusAnterior`, `statusNovo`, `autorId`, `solicitanteId`, `tecnicoAtualId`, `tecnicoAnteriorId`, `equipeId`, `abertoPorAtendente`, `observacao`, `ocorridoEm`) em `src/main/java/br/edu/uea/chamados/event/ChamadoStatusAlteradoEvent.java`
- [X] T019 [US12] Implementar `HistoricoChamadoListener` e `NotificacaoChamadoListener` anotados com `@EventListener` para gravar automaticamente `HistoricoChamado` e determinar os destinatários por transição/ação (`ABERTURA` → técnicos ativos da equipe + solicitante se aberto por atendente; `ENCAMINHAMENTO` → técnicos ativos da equipe de destino; `REABERTURA` → técnico anterior + técnicos ativos da equipe; `ASSUNCAO` e `REGISTRO_SOLUCAO` → solicitante; `CONFIRMACAO_RESOLUCAO` → técnico responsável) persistindo registros em `Notificacao` (`lida = false`) em `src/main/java/br/edu/uea/chamados/event/`
- [X] T020 [P] [US2] Implementar `ProtocoloGeneratorService` gerando protocolo único e imutável no formato `CH-AAAAMMDD-NNNN` com checagem de unicidade via `ChamadoRepository` em `src/main/java/br/edu/uea/chamados/service/ProtocoloGeneratorService.java`
- [X] T021 [US2] Implementar em `ChamadoService` os fluxos de abertura recebendo explicitamente o identificador/papel do ator (`abrirComoSolicitante` — US2/H1 e `abrirComoAtendente` localizando solicitante por ID ou matrícula — US8/H7), exigindo categoria `ativa = true`, herdando equipe padrão da categoria quando presente, gerando protocolo único, definindo `status = ABERTO`, gravando `HistoricoChamado` (`ABERTURA`) e publicando `ChamadoStatusAlteradoEvent` via `ApplicationEventPublisher` em `src/main/java/br/edu/uea/chamados/service/ChamadoService.java`
- [X] T022 [US9] Implementar em `ChamadoService` os fluxos do atendente (`atualizarDadosEnquantoAberto` — US10/H9 e `classificarEEncaminhar` — US9/H8), bloqueando com `BusinessConflictException` (409) quando `status != ABERTO`, exigindo categoria ativa e equipe válida (da requisição ou padrão da categoria), registrando `HistoricoChamado` (`ATUALIZACAO_DADOS` / `ENCAMINHAMENTO`) e publicando `ChamadoStatusAlteradoEvent` com `acao = ENCAMINHAMENTO` para notificar a equipe de destino em `src/main/java/br/edu/uea/chamados/service/ChamadoService.java`
- [X] T023 [US5] Implementar em `ChamadoService` os fluxos do técnico (`listarFila` — US4/H4; `assumirChamado` — US5/H5 utilizando `findByIdForUpdate` para impedir dupla atribuição e validar `status IN (ABERTO, REABERTO)` e `tecnico == null`, alterando para `EM_ATENDIMENTO`; `registrarSolucao` — US6/H6 exigindo `status == EM_ATENDIMENTO`, técnico autenticado igual ao responsável e `solucao` não vazia, com `diagnostico` opcional, alterando para `AGUARDANDO_CONFIRMACAO`), gravando `HistoricoChamado` e publicando `ChamadoStatusAlteradoEvent` em `src/main/java/br/edu/uea/chamados/service/ChamadoService.java`
- [X] T024 [US7] Implementar em `ChamadoService` os fluxos de confirmação/reabertura e acompanhamento (`confirmarResolucao` → `CONCLUIDO` com `dataEncerramento` e `reabrirChamado` com `motivo` obrigatório → `REABERTO` limpando `tecnico` para retorno à fila — US7/H3; `buscarPorId`, `buscarPorProtocolo` e `listarHistorico` validando posse quando `SOLICITANTE` — US3/H2; `consultarComFiltros` validando `dataInicio <= dataFim` — US11) em `src/main/java/br/edu/uea/chamados/service/ChamadoService.java`
- [X] T025 [P] [US2] Criar `StorageProperties` em `src/main/java/br/edu/uea/chamados/config/StorageProperties.java` e implementar `AnexoService` (validar arquivo não vazio, extensões/MIME `PNG`/`JPG`/`JPEG`/`PDF`/`TXT`, tamanho `<= 5_242_880` bytes, verificação de permissão por papel/dono, salvar binário com nome UUID sanitizado, persistir `Anexo` + `HistoricoChamado`, listar e disponibilizar download seguro) em `src/main/java/br/edu/uea/chamados/service/AnexoService.java`
- [X] T026 [P] [US12] Implementar `NotificacaoService` (listar notificações paginadas do usuário autenticado com filtro `apenasNaoLidas`, marcar notificação individual como lida validando que pertence ao usuário autenticado e marcar todas como lidas) em `src/main/java/br/edu/uea/chamados/service/NotificacaoService.java`
- [X] T027 [P] [US13] Implementar `EquipeService` (`src/main/java/br/edu/uea/chamados/service/EquipeService.java`) e `UsuarioService` (`src/main/java/br/edu/uea/chamados/service/UsuarioService.java`) com cadastro por papel (`SOLICITANTE`, `TECNICO` vinculado a `Equipe` ativa + `especialidade`, `ATENDENTE`, `ADMIN`), validação de unicidade de matrícula e e-mail (`409`), hash BCrypt da senha, atualização, ativação/desativação, manutenção de `criadoEm`/`atualizadoEm` e logs estruturados de auditoria administrativa
- [X] T028 [P] [US14] Implementar `CategoriaService` (criar, listar, editar, reativar, desativar `ativa = false` preservando histórico, atualizar `criadoEm`/`atualizadoEm` com logs de auditoria administrativa, e `excluir` bloqueando com `BusinessConflictException` 409 se `chamadoRepository.existsByCategoriaId(id)` for verdadeiro) em `src/main/java/br/edu/uea/chamados/service/CategoriaService.java`
- [X] T029 [P] [US15] Implementar `RelatorioService` (validar `dataInicio <= dataFim`, calcular `totalChamados`, `concluidos`, `pendentes`, `totalReaberturas`, `taxaReaberturaPercentual`, agrupamentos `porStatus`/`porPrioridade`/`porCategoria`/`porEquipe` e `tempoMedioAtendimentoMinutos` sem divisão por zero; exportar `PDF` via OpenPDF `3.0.5` e `CSV` UTF-8 RFC 4180) em `src/main/java/br/edu/uea/chamados/service/RelatorioService.java`
- [X] T030 Criar testes de serviço cobrindo todas as transições válidas e inválidas da máquina de estados, teste concorrente multi-thread (`CountDownLatch` com 2 threads simultâneas) validando `SC-003` (1 sucesso + 1 `BusinessConflictException` 409 sem dupla atribuição), disparo de `ChamadoStatusAlteradoEvent` gerando `Notificacao` via `@EventListener` em cada mudança de status e encaminhamento, bloqueio de exclusão de categoria vinculada e cálculos/exportação PDF e CSV em `src/test/java/br/edu/uea/chamados/service/ChamadoServiceAndObserverTest.java` e `src/test/java/br/edu/uea/chamados/service/AdminAndRelatorioServiceTest.java`

**Verificação Objetiva — Fase 2**:
- Executar `.\mvnw.cmd test -Dtest=ChamadoServiceAndObserverTest,AdminAndRelatorioServiceTest` com 100% de aprovação (exit code `0`).
- Evidenciar nos testes automatizados que: (a) cada transição de status grava exatamente 1 `HistoricoChamado` e cria `Notificacao` via `@EventListener`, (b) tentar assumir chamado já `EM_ATENDIMENTO` lança `BusinessConflictException`, (c) reabrir limpa `tecnico` e exige `motivo`, (d) excluir categoria com chamado vinculado lança `BusinessConflictException`, e (e) exportação PDF gera cabeçalho `%PDF` válido e CSV gera colunas consistentes.

---

## Fase 3: DTOs, Controllers e Filtros Dinâmicos

**Objetivo**: Expor todos os endpoints REST (`/api/v1/**`) usando Java `record`s com Bean Validation, implementar `ChamadoSpecification` com paginação no banco (`page=0`, `size=20`) e configurar tratamento global de exceções (`400`, `401`, `403`, `404`, `409`).  
**Histórias Vinculadas**: `US2 (H1)`, `US3 (H2)`, `US4 (H4)`, `US5 (H5)`, `US6 (H6)`, `US7 (H3)`, `US8 (H7)`, `US9 (H8)`, `US10 (H9)`, `US11`, `US12`, `US13 (H10)`, `US14 (H11)`, `US15 (H12)`.

- [X] T031 [P] Criar DTOs `record` comuns (`PageResponse<T>`, `ApiErrorResponse`, `FieldValidationError`) em `src/main/java/br/edu/uea/chamados/dto/common/`, a interface `CurrentUserProvider` (resolução de `UUID` e `Papel` do ator atual, desacoplando controllers da Fase 3 da camada JWT da Fase 4) em `src/main/java/br/edu/uea/chamados/security/CurrentUserProvider.java` e configurar `WebConfig` (paginação padrão `page=0`, `size=20`, máximo `100`) em `src/main/java/br/edu/uea/chamados/config/WebConfig.java`
- [X] T032 [P] [US2] Criar DTOs `record` de chamados e histórico (`AbrirChamadoRequest`, `AbrirChamadoAtendenteRequest`, `AtualizarChamadoRequest`, `EncaminharChamadoRequest`, `RegistrarSolucaoRequest`, `ConfirmarResolucaoRequest`, `ReabrirChamadoRequest`, `ChamadoResumoResponse`, `ChamadoDetalheResponse`, `HistoricoChamadoResponse`) com validações `@NotBlank`, `@NotNull`, `@Size` em `src/main/java/br/edu/uea/chamados/dto/chamado/`
- [X] T033 [P] [US12] Criar DTOs `record` de anexos (`AnexoResponse` em `src/main/java/br/edu/uea/chamados/dto/anexo/`), notificações (`NotificacaoResponse` em `src/main/java/br/edu/uea/chamados/dto/notificacao/`), administração (`CriarUsuarioRequest`, `AtualizarUsuarioRequest`, `AtualizarStatusRequest`, `UsuarioResponse`, `EquipeRequest`, `EquipeResponse`, `CategoriaRequest`, `CategoriaResponse` em `src/main/java/br/edu/uea/chamados/dto/admin/`) e relatórios (`IndicadoresRelatorioResponse` incluindo `taxaReaberturaPercentual`, `FormatoRelatorio` em `src/main/java/br/edu/uea/chamados/dto/relatorio/`)
- [X] T034 [US11] Implementar `ChamadoSpecification` compondo filtros dinâmicos no banco (`status`, `prioridade`, `setor`, `categoriaId`, `tecnicoId`, `equipeId`, `solicitanteId`, `dataInicio`, `dataFim`, `protocolo`, `termo`) e `Specification` da fila técnica (`status IN (ABERTO, REABERTO)` e `tecnico IS NULL` com ordenação `CASE WHEN prioridade = 'ALTA' THEN 1 WHEN 'MEDIA' THEN 2 ELSE 3 END ASC, dataAbertura ASC`) em `src/main/java/br/edu/uea/chamados/repository/spec/ChamadoSpecification.java`
- [X] T035 [US3] Implementar `GlobalExceptionHandler` (`@RestControllerAdvice`) retornando `ApiErrorResponse` para `400` (`MethodArgumentNotValidException`, `ConstraintViolationException`, `HttpMessageNotReadableException`, `MaxUploadSizeExceededException`, `BusinessValidationException`), `401` (`UnauthorizedException`, `AuthenticationException`), `403` (`ForbiddenOperationException`, `AccessDeniedException`), `404` (`ResourceNotFoundException`) e `409` (`BusinessConflictException`, `DataIntegrityViolationException`, `ObjectOptimisticLockingFailureException`, `PessimisticLockingFailureException`) em `src/main/java/br/edu/uea/chamados/exception/GlobalExceptionHandler.java`
- [X] T036 [US2] Implementar `ChamadoController` injetando `CurrentUserProvider` (`/api/chamados`: `POST`, `POST /atendente`, `GET` com filtros + `@PageableDefault(page=0, size=20)`, `GET /fila`, `GET /{id}`, `GET /protocolo/{protocolo}`, `GET /{id}/historico`, `PUT /{id}`, `PATCH /{id}/encaminhar`, `PATCH /{id}/assumir`, `PATCH /{id}/solucao`, `PATCH /{id}/confirmar`, `PATCH /{id}/reabrir`) em `src/main/java/br/edu/uea/chamados/controller/ChamadoController.java`
- [X] T037 [P] [US2] Implementar `AnexoController` (`/api/chamados/{chamadoId}/anexos`: upload `multipart/form-data`, listagem e download `/{anexoId}/download` com `Content-Disposition: attachment`) em `src/main/java/br/edu/uea/chamados/controller/AnexoController.java`
- [X] T038 [P] [US12] Implementar `NotificacaoController` (`/api/notificacoes`: `GET` paginado com `apenasNaoLidas`, `PATCH /{id}/lida`, `PATCH /marcar-todas-lidas`) em `src/main/java/br/edu/uea/chamados/controller/NotificacaoController.java`
- [X] T039 [P] [US13] Implementar `UsuarioController` (`/api/usuarios`), `EquipeController` (`/api/equipes`), `CategoriaController` (`/api/categorias` com `PATCH /desativar`, `PATCH /ativar` e `DELETE`) e `RelatorioController` (`/api/relatorios/indicadores` e `/api/relatorios/exportar?formato=PDF|CSV`) em `src/main/java/br/edu/uea/chamados/controller/`
- [X] T040 Criar testes integrados MockMvc (`@AutoConfigureMockMvc(addFilters = false)` + `FallbackCurrentUserProvider` antes da Fase 4) validando serialização de DTOs `record`, combinação de filtros dinâmicos em `GET /api/chamados`, paginação (`page=0, size=20`) executada no banco com checagem de paginação eficiente (`SC-006`), ordenação semântica da fila (`ALTA` > `MEDIA` > `BAIXA` + `dataAbertura ASC`) e respostas `ApiErrorResponse` para `400`, `404` e `409` em `src/test/java/br/edu/uea/chamados/controller/ChamadoControllerIntegrationTest.java`

**Verificação Objetiva — Fase 3**:
- Executar `.\mvnw.cmd test -Dtest=ChamadoControllerIntegrationTest` com 100% de aprovação (exit code `0`).
- Confirmar nos testes que: (a) todos os DTOs em `dto/**` são Java `record`s, (b) `GET /api/v1/chamados` aplica filtros combinados + paginação padrão `page=0, size=20` no banco, (c) `GET /api/v1/chamados/fila` ordena `ALTA → MEDIA → BAIXA` e depois `dataAbertura ASC`, e (d) erros `400`, `404` e `409` retornam `ApiErrorResponse` padronizado.

---

## Fase 4: Segurança JWT e Permissões por Papel

**Objetivo**: Configurar autenticação stateless JWT via Spring Security + OAuth2 Resource Server / JOSE (`HS256`) e controle de acesso baseado nos papéis `SOLICITANTE`, `TECNICO`, `ATENDENTE` e `ADMIN`, além de isolamento de posse dos recursos.  
**Histórias Vinculadas**: `US1` (principal) e enforcement de segurança sobre `US2`–`US15`.

- [X] T041 [P] [US1] Criar DTOs `record` de autenticação (`LoginRequest`, `LoginResponse`, `UsuarioAutenticadoResponse`) em `src/main/java/br/edu/uea/chamados/dto/auth/` e propriedades tipadas `JwtProperties` (`app.security.jwt.secret`, `expiration-seconds`, `issuer`) em `src/main/java/br/edu/uea/chamados/security/JwtProperties.java`
- [X] T042 [US1] Implementar `CustomUserDetailsService` (autenticação por e-mail ou matrícula bloqueando `ativo == false`), `JwtTokenService` (emissão de token `HS256` via `JwtEncoder` com claims `sub`, `uid`, `nome`, `role`, `iat`, `exp`) e `SecurityContextHelper implements CurrentUserProvider` (resolução do `UUID` e `Papel` do usuário autenticado via `SecurityContextHolder` / `Jwt`) em `src/main/java/br/edu/uea/chamados/security/`
- [X] T043 [US1] Implementar `RestSecurityExceptionHandlers` (`401` e `403` retornando `ApiErrorResponse` JSON) e `SecurityConfig` (`SecurityFilterChain` stateless, `NimbusJwtEncoder` e `NimbusJwtDecoder` HS256, `BCryptPasswordEncoder`, `JwtAuthenticationConverter` convertendo claim `role` em `ROLE_<PAPEL>`, `@EnableMethodSecurity`, liberando `/api/auth/login`, `/v3/api-docs/**`, `/swagger-ui/**`, `/swagger-ui.html` e `/h2-console/**` apenas no perfil `dev`) em `src/main/java/br/edu/uea/chamados/security/`
- [X] T044 [US1] Implementar `AuthService` (`src/main/java/br/edu/uea/chamados/service/AuthService.java`), `AuthController` (`POST /api/auth/login`, `GET /api/auth/me` em `src/main/java/br/edu/uea/chamados/controller/AuthController.java`) e `DevUsersInitializer` (usuários BCrypt iniciais para os 4 papéis em `dev`) em `src/main/java/br/edu/uea/chamados/config/DevUsersInitializer.java`
- [X] T045 [US1] Aplicar `@PreAuthorize` conforme matriz RBAC de [rest-api-contracts.md](contracts/rest-api-contracts.md) em todos os controllers (`ChamadoController`, `AnexoController`, `NotificacaoController`, `UsuarioController`, `EquipeController`, `CategoriaController`, `RelatorioController`) e conectar `SecurityContextHelper` nos serviços para garantir isolamento por dono/responsável
- [X] T046 [US1] Criar testes integrados de segurança cobrindo login por e-mail e matrícula (`200`), senha inválida e usuário desativado (`401`), requisições sem token ou com token inválido/expirado (`401`), violação de papel em cada grupo de rotas (`403`) e acesso cruzado entre solicitantes/técnicos (`403`) em `src/test/java/br/edu/uea/chamados/security/SecurityRbacIntegrationTest.java`

**Verificação Objetiva — Fase 4**:
- Executar `.\mvnw.cmd test -Dtest=SecurityRbacIntegrationTest` com 100% de aprovação (exit code `0`).
- Confirmar que todos os 4 papéis (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`) conseguem obter JWT via `POST /api/v1/auth/login`, que qualquer endpoint protegido sem token retorna `401` em JSON padronizado e que violações de papel ou posse retornam `403` em JSON padronizado.

---

## Fase 5: Swagger/OpenAPI e Dados de Teste

**Objetivo**: Configurar documentação interativa Swagger/OpenAPI com autenticação Bearer JWT, habilitar o perfil `dev` (H2 + `data.sql` para todos os perfis) e validar os fluxos BDD ponta a ponta.  
**Histórias Vinculadas**: Cobertura transversal de `US1`–`US15` (`H1`–`H12`) + documentação OpenAPI e massa de demonstração.

- [X] T047 [P] Criar `OpenApiConfig` configurando `springdoc-openapi-starter-webmvc-ui`, informações da API e esquema de segurança `bearerAuth` (HTTP Bearer JWT) em `src/main/java/br/edu/uea/chamados/config/OpenApiConfig.java`
- [X] T048 [P] Adicionar anotações OpenAPI (`@Tag`, `@Operation`, `@ApiResponses`, `@Parameter`, `@ParameterObject`) em todos os controllers (`src/main/java/br/edu/uea/chamados/controller/*.java`) refletindo [openapi.yaml](contracts/openapi.yaml)
- [X] T049 [P] Configurar perfil `dev` em `src/main/resources/application-dev.properties` (H2 `jdbc:h2:mem:chamadosdb;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH`, console `/h2-console` habilitado, `ddl-auto: create-drop`, `defer-datasource-initialization: true`, `sql.init.mode: always`, Swagger UI habilitado)
- [X] T050 Criar `src/main/resources/data.sql` com dados iniciais de teste (3 equipes, 5 categorias sendo 1 desativada com chamado histórico, usuários dos 4 papéis `ADMIN`, `ATENDENTE`, 2 `TECNICO` e 2 `SOLICITANTE` com hashes BCrypt compatíveis com [quickstart.md](quickstart.md), 6 chamados nos 5 estados, `historico_chamados` e `notificacoes`)
- [X] T051 Criar suíte de testes ponta a ponta executando os cenários BDD de [quickstart.md](quickstart.md) (`H1`–`H12`, Observer, filtros dinâmicos, relatórios PDF/CSV), validando carga do `data.sql` no perfil `dev` e disponibilidade de `/v3/api-docs` e `/swagger-ui/index.html` em `src/test/java/br/edu/uea/chamados/ChamadosEndToEndTest.java`

**Verificação Objetiva — Fase 5**:
- Executar `.\mvnw.cmd test` (suíte completa) com 100% de aprovação (exit code `0`).
- Subir no perfil `dev` (`.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"`) e confirmar: `GET /v3/api-docs` retorna `200` contendo o esquema `bearerAuth` e todos os grupos de rotas; `GET /swagger-ui/index.html` retorna `200`; `POST /api/v1/auth/login` autentica com sucesso as credenciais de `ADMIN`, `ATENDENTE`, `TECNICO` e `SOLICITANTE` carregadas pelo `data.sql`.

---

## Fase 6: PostgreSQL e Docker Compose

**Objetivo**: Configurar o perfil `prod` com PostgreSQL (`ddl-auto: update` ou `validate`), empacotar a API em `Dockerfile` multi-stage, orquestrar `docker-compose.yml` e documentar execução completa no `README.md`.  
**Histórias Vinculadas**: Infraestrutura de entrega e persistência em produção para todas as histórias `US1`–`US15`.

- [X] T052 [P] Configurar perfil `prod` em `src/main/resources/application-prod.properties` (PostgreSQL via `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `spring.jpa.hibernate.ddl-auto=${JPA_DDL_AUTO:update}` suportando `update` ou `validate`, `spring.h2.console.enabled=false`, `spring.sql.init.mode=never`, `JWT_SECRET` via variável de ambiente, `app.storage.anexos-dir=${ANEXOS_DIR:/app/uploads}`) e `ProdSeedInitializer` idempotente
- [X] T053 [P] Criar `Dockerfile` multi-stage (`eclipse-temurin:21-jdk` executando `./mvnw package -DskipTests` → `eclipse-temurin:21-jre-alpine` com usuário não-root, diretório `/app/uploads`, `HEALTHCHECK` e `EXPOSE 8080`) e `.dockerignore` na raiz do repositório
- [X] T054 Criar `docker-compose.yml` (serviço `db` `postgres:16-alpine` com volume `pgdata` e `healthcheck` `pg_isready`; serviço `api` com `SPRING_PROFILES_ACTIVE=prod`, `depends_on: condition: service_healthy`, volume `anexos_data`, `healthcheck` e porta `8080`) e `.env.example` na raiz do repositório
- [X] T055 Criar `README.md` na raiz do repositório com instruções de pré-requisitos, build/testes via Maven Wrapper, execução em `dev` (H2 + tabela de credenciais do `data.sql`), execução em `prod` (PostgreSQL + Docker Compose), lista de endpoints principais, arquitetura/padrões aplicados e link para a documentação em `docs/` e `specs/001-chamados-suporte-ti/`
- [ ] T056 Validar build e execução em containers: executar `docker compose config`, `docker compose up --build -d`, confirmar status `healthy` do PostgreSQL e inicialização sem erros da API em `prod`, validar resposta `200` em `http://localhost:8080/v3/api-docs` e `404` em `/h2-console`, e encerrar com `docker compose down`

**Verificação Objetiva — Fase 6**:
- `docker compose config` retorna exit code `0`.
- `docker compose up --build -d` constrói a imagem via Maven Wrapper sem erro, sobe `db` (`healthy`) e `api` no perfil `prod` conectado ao PostgreSQL (`JPA_DDL_AUTO=update` e validado também com `validate` após criação inicial), com `/v3/api-docs` respondendo `200` e `/h2-console` desabilitado.
- `.\mvnw.cmd test` continua passando integralmente após todas as adições.

---

## Rastreabilidade: Histórias de Usuário → Tarefas e Teste Independente

| História | Papel | Prioridade | Tarefas Vinculadas | Critério de Teste Independente |
| :--- | :--- | :---: | :--- | :--- |
| **US1** — Autenticação e RBAC | Todos | P1 | `T006`, `T041`–`T046` | Login por e-mail/matrícula gera JWT válido; sem token → `401`; papel indevido ou usuário inativo → `403`/`401` |
| **US2 (H1)** — Abrir chamado + anexos | Solicitante | P1 | `T009`, `T011`, `T014`, `T020`, `T021`, `T025`, `T032`, `T036`, `T037` | Cria chamado com protocolo único, status `ABERTO`, histórico, notificação e anexo válido (`<= 5 MB`) |
| **US3 (H2)** — Acompanhar chamado | Solicitante | P1 | `T010`, `T015`, `T024`, `T035`, `T036` | Visualiza próprios chamados + histórico cronológico; acesso a chamado de terceiro → `403` |
| **US4 (H4)** — Visualizar fila | Técnico | P1 | `T009`, `T023`, `T034`, `T036` | Retorna apenas `ABERTO`/`REABERTO` com `tecnico == null`, ordenados por `ALTA > MEDIA > BAIXA` e `dataAbertura ASC` |
| **US5 (H5)** — Assumir chamado | Técnico | P1 | `T009`, `T014`, `T023`, `T030`, `T036` | Muda para `EM_ATENDIMENTO` com lock pessimista; segunda tentativa simultânea/subsequente → `409` |
| **US6 (H6)** — Registrar solução | Técnico | P1 | `T023`, `T030`, `T032`, `T036` | Exige `solucao` não vazia e técnico responsável; muda para `AGUARDANDO_CONFIRMACAO` + histórico + notificação |
| **US7 (H3)** — Confirmar ou reabrir | Solicitante | P1 | `T024`, `T030`, `T032`, `T036` | Confirmação → `CONCLUIDO` com `dataEncerramento`; reabertura exige `motivo` → `REABERTO` e limpa `tecnico` |
| **US8 (H7)** — Abrir p/ funcionário | Atendente | P2 | `T007`, `T013`, `T021`, `T032`, `T036` | Localiza solicitante por matrícula/ID e abre como `ABERTO` vinculando solicitante e atendente; inexistente → `404` |
| **US9 (H8)** — Classificar e encaminhar | Atendente | P2 | `T008`, `T022`, `T032`, `T036` | Classifica e encaminha para equipe enquanto `ABERTO`; categoria sem equipe ou status `!= ABERTO` → `409` |
| **US10 (H9)** — Atualizar dados | Atendente | P2 | `T022`, `T032`, `T036` | Complementa chamado enquanto `ABERTO` gravando histórico; bloqueia após início do atendimento (`409`) |
| **US11** — Filtros dinâmicos + paginação | Todos (por escopo) | P2 | `T014`, `T024`, `T031`, `T034`, `T036`, `T040` | Combina `status`, `prioridade`, `setor`, `categoriaId`, `tecnicoId`, período com `page=0, size=20`; `dataInicio > dataFim` → `400` |
| **US12** — Notificações (Observer) | Todos | P2 | `T012`, `T015`, `T018`, `T019`, `T026`, `T033`, `T038`, `T030` | Toda mudança de status dispara `ApplicationEventPublisher` → `@EventListener` cria `Notificacao`; consulta/marcação isolada por usuário |
| **US13 (H10)** — Usuários e equipes | Admin | P3 | `T005`, `T007`, `T013`, `T027`, `T033`, `T039` | Cria/edita/desativa equipes e usuários; matrícula/e-mail duplicado → `409`; restrito a `ADMIN` |
| **US14 (H11)** — Categorias e prioridades | Admin | P3 | `T008`, `T014`, `T028`, `T030`, `T033`, `T039` | `DELETE` bloqueado com `409` se houver chamados vinculados; desativação preserva histórico e impede uso em novos chamados |
| **US15 (H12)** — Relatórios PDF/CSV | Admin | P3 | `T029`, `T030`, `T033`, `T039` | Indicadores exatos por filtros + exportação `PDF` e `CSV`; período invertido → `400`; restrito a `ADMIN` |

---

## Dependencies & Execution Order

### Ordem entre Fases

```text
Fase 1 (Domínio e Repositories)
   └──► Fase 2 (Serviços, Regras de Negócio e Observer)
           └──► Fase 3 (DTOs, Controllers e Filtros Dinâmicos)
                   └──► Fase 4 (Segurança JWT e Permissões por Papel)
                           └──► Fase 5 (Swagger/OpenAPI e Dados de Teste)
                                   └──► Fase 6 (PostgreSQL e Docker Compose)
```

- Cada fase só avança após aprovação integral da sua **Verificação Objetiva**.
- Dentro de cada fase, tarefas marcadas com `[P]` podem ser executadas em paralelo por atuarem em arquivos independentes.

### Exemplos de Execução Paralela por Fase

- **Fase 1**: `T004` (enums) + `T005` (`Equipe`) + `T006` (`Usuario`) + `T008` (`Categoria`) em paralelo; após `T009` (`Chamado`), `T010` (`HistoricoChamado`) + `T011` (`Anexo`) + `T012` (`Notificacao`) + `T013`/`T014`/`T015` (repositories) em paralelo.
- **Fase 2**: `T017` (exceções) + `T018` (`ChamadoStatusAlteradoEvent`) + `T020` (`ProtocoloGeneratorService`) em paralelo; após `ChamadoService`, `T025` (`AnexoService`) + `T026` (`NotificacaoService`) + `T027` (`Usuario/EquipeService`) + `T028` (`CategoriaService`) + `T029` (`RelatorioService`) em paralelo.
- **Fase 3**: `T031` + `T032` + `T033` (todos os pacotes de DTOs `record`) em paralelo; após `T036` (`ChamadoController`), `T037` (`AnexoController`) + `T038` (`NotificacaoController`) + `T039` (`Usuario/Equipe/Categoria/RelatorioController`) em paralelo.
- **Fase 5**: `T047` (`OpenApiConfig`) + `T048` (anotações OpenAPI) + `T049` (`application-dev.yml`) em paralelo.
- **Fase 6**: `T052` (`application-prod.yml`) + `T053` (`Dockerfile` + `.dockerignore`) em paralelo.

### Estratégia de Entrega Incremental (MVP)

- **Núcleo MVP (`P1`)**: Ao concluir as tarefas vinculadas a `US1`–`US7` ao longo das Fases 1–4, o sistema já executa o ciclo completo autenticado e seguro do chamado (`ABERTO → EM_ATENDIMENTO → AGUARDANDO_CONFIRMACAO → CONCLUIDO / REABERTO`) com histórico, fila priorizada e proteção contra dupla atribuição.
- **Incremento Operacional (`P2`)**: Adiciona balcão do atendente (`US8`–`US10`), filtros dinâmicos paginados (`US11`) e notificações Observer (`US12`).
- **Incremento Gerencial e Produção (`P3` + Fases 5–6)**: Fecha gestão de usuários/equipes/categorias (`US13`–`US14`), relatórios `PDF`/`CSV` (`US15`), Swagger UI + `data.sql` (`dev`) e PostgreSQL + Docker Compose (`prod`).
