# Tasks: Frontend Web Angular & Organização em Monorepositório

**Input**: Design documents from `specs/002-frontend-chamados-ti/`  
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)  
**Tests**: Incluídos testes unitários/de componente essenciais por fase + verificação prática obrigatória ao final de cada fase.  
**Organization**: Estruturada exatamente nas **5 fases** do plano, vinculando cada tarefa funcional às histórias de usuário (`US1`–`US5`) e preservando integralmente `specs/001-chamados-suporte-ti/`.

## Format: `[ID] [P?] [Story?] Description with file path`

- **[P]**: Tarefa paralelizável (arquivos distintos, sem dependência de tarefa incompleta na mesma fase).
- **[Story]**: História de usuário atendida (`[US1]` a `[US5]`). Tarefas puramente estruturais de monorepo (Fase 1 inicial) e empacotamento Docker (Fase 5) não carregam rótulo `[US]`.

---

## Fase 1: Reorganização do Monorepo, Estrutura Base Angular, Layout/Menu por Perfil e Login/AuthGuard/Interceptor JWT (`US1`)

**Goal**: Separar `backend/` e `frontend/` preservando `.git`, `.specify`, `specs` e `docs` na raiz (sem segundo `.git`), configurar proxy `/api/** -> http://localhost:8080`, criar base visual/shared do Figma e entregar a **US1** completa (Login, JWT exclusivamente em memória, logout, layout/menu por papel, guards e interceptors `401/403/400/404/409`).

**Independent Test (`US1`)**: Autenticar os 4 papéis (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`) em `/login`, validar ausência de JWT em `localStorage`/`sessionStorage`, redirecionamento automático por perfil, bloqueio `403` ao acessar rota de outro papel, redirecionamento ao `/login` em resposta `401` e limpeza total da sessão no logout.

### Reorganização do Monorepo & Setup Angular

- [X] T001 Mover os arquivos atuais da API (`pom.xml`, `src/`, `mvnw`, `mvnw.cmd`, `.mvn/`, `Dockerfile`) para `backend/` via `git mv`, preservando `.git/`, `.specify/`, `.agents/`, `specs/` e `docs/` na raiz
- [X] T002 Atualizar `.gitignore` na raiz para ignorar `frontend/node_modules/`, `frontend/dist/`, `frontend/.angular/` e artefatos de build/testes do frontend
- [X] T003 Gerar aplicação Angular standalone em `frontend/` com `--skip-git --style=css --ssr=false` garantindo que nenhum diretório `.git` interno seja criado em `frontend/package.json` e `frontend/angular.json`
- [X] T004 [P] Configurar proxy local `/api/**` → `http://localhost:8080` em `frontend/proxy.conf.json` e referenciá-lo em `serve.options.proxyConfig` no `frontend/angular.json`
- [X] T005 [P] Definir tokens visuais do Figma (`Inter`, `#2563EB`, `#0F172A`, `#F8FAFC`, `#DBEAFE`, `#FFEDD5`, `#DCFCE7`) e classes utilitárias (topbar, sidebar, cards, tabelas, botões, badges) em `frontend/src/styles.css` e `frontend/src/index.html`
- [X] T006 [P] Criar tipos base e contratos comuns (`Papel`, `Prioridade`, `StatusChamado`, `AcaoHistorico`, `FormatoRelatorio`, `PageResponse<T>`, `ApiErrorResponse`, `FieldValidationError`) em `frontend/src/app/core/models/common.model.ts`

### Infraestrutura Compartilhada (Estados, Erros e Badges)

- [X] T007 [P] Criar utilitário para extrair `ApiErrorResponse` e aplicar `fieldErrors` diretamente nos controles de `FormGroup` em `frontend/src/app/shared/utils/form-error-mapper.ts`
- [X] T008 [P] Criar componentes compartilhados `LoadingStateComponent`, `EmptyStateComponent`, `ErrorBannerComponent`, `PaginationComponent` (`page=0`, `size=20`) e `ConfirmDialogComponent` em `frontend/src/app/shared/components/`
- [X] T009 [P] Criar componentes `StatusBadgeComponent` (`ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO`) e `PrioridadeBadgeComponent` (`BAIXA`, `MEDIA`, `ALTA`) em `frontend/src/app/shared/components/`

### Autenticação, Guards, Interceptors e Shell (`US1`)

- [X] T010 [P] [US1] Criar interfaces `LoginRequest`, `LoginResponse`, `UsuarioAutenticadoResponse` e `SessaoUsuario` em `frontend/src/app/core/models/auth.model.ts`
- [X] T011 [US1] Implementar `AuthService` armazenando `accessToken` e `SessaoUsuario` exclusivamente em memória (`signal`/`computed`, sem `localStorage`/`sessionStorage`), com `login()` (`POST /api/auth/login`), `carregarPerfilAtual()` (`GET /api/auth/me`), `logout()` e `getHomeRouteByRole()` em `frontend/src/app/core/auth/auth.service.ts`
- [X] T012 [P] [US1] Implementar `authInterceptor` funcional anexando `Authorization: Bearer <token>` nas chamadas `/api/*` (exceto `/api/auth/login`) em `frontend/src/app/core/interceptors/auth.interceptor.ts`
- [X] T013 [P] [US1] Implementar `errorInterceptor` funcional limpando a sessão em memória e redirecionando para `/login?expired=true` em HTTP `401` (fora do `/api/auth/login`), além de normalizar erros `400`, `403`, `404` e `409` em `frontend/src/app/core/interceptors/error.interceptor.ts`
- [X] T014 [P] [US1] Implementar guards funcionais `authGuard`, `roleGuard(allowedRoles)` (redirecionando para `/acesso-negado` em papel não permitido) e `guestGuard` em `frontend/src/app/core/auth/auth.guards.ts`
- [X] T015 [US1] Implementar `ShellLayoutComponent` com topbar (`HelpDesk TI` contextual, badge de perfil e botão `Sair`) e sidebar dinâmica por `Papel` (incluindo contador `Notificações (N)`) em `frontend/src/app/shared/components/shell-layout/shell-layout.component.ts`
- [X] T016 [P] [US1] Implementar `LoginPageComponent` (TELA 1 Figma: Reactive Form `login` e `senha` obrigatórios, estado de carregamento bloqueando duplo clique, alertas `400`/`401`) em `frontend/src/app/features/auth/login-page.component.ts`
- [X] T017 [P] [US1] Implementar `ForbiddenPageComponent` (estado `403`) e `NotFoundPageComponent` (estado `404`) com botão de retorno à rota inicial do papel em `frontend/src/app/features/auth/`
- [X] T018 [US1] Configurar `provideRouter`, `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))` em `frontend/src/app/app.config.ts` e árvore completa de rotas lazy-loaded em `frontend/src/app/app.routes.ts`
- [X] T019 [P] [US1] Criar testes unitários de `AuthService` (verificando ausência de gravação em `localStorage`/`sessionStorage`), `authInterceptor`, `errorInterceptor` (`401`/`403`/`409`) e `roleGuard` em `frontend/src/app/core/auth/auth.service.spec.ts`

### Verificação Prática da Fase 1

- **Comandos**:
  - `cd backend; .\mvnw.cmd test` (confirmar que a mudança para `backend/` preservou 100% dos testes da API).
  - `cd frontend; npm test -- --watch=false; npm run build` (testes unitários da base + build sem erros).
  - Subir backend (`.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"`) e frontend (`npm start`).
- **Critério de Aprovação**: Login inválido exibe erro `401`; login com os 4 usuários do `data.sql` redireciona à rota inicial de cada papel; `localStorage` e `sessionStorage` permanecem vazios; acesso direto a `/admin/relatorios` como `SOLICITANTE` exibe `/acesso-negado` (`403`); botão `Sair` encerra sessão e redireciona para `/login`.

---

## Fase 2: Fluxo do Solicitante — Abertura, Listagem com Filtros, Detalhes, Histórico, Notificações e Confirmação/Reabertura (`US2`)

**Goal**: Entregar a **US2** completa permitindo ao `SOLICITANTE` listar/filtrar seus chamados (`TELA 2`), abrir novos chamados com anexos opcionais (`TELA 3`), consultar detalhes/histórico/anexos, gerenciar notificações e confirmar solução (`CONCLUIDO`) ou reabrir com motivo (`REABERTO`).

**Independent Test (`US2`)**: Autenticar como `solicitante1@uea.edu.br`, abrir chamado com anexo válido (`<= 5 MB`), validar rejeição de anexo inválido, filtrar lista até obter estado vazio, visualizar histórico e anexos, marcar notificações como lidas e executar tanto confirmação quanto reabertura com motivo obrigatório.

### Modelos, Validações & Serviços (`US2`)

- [X] T020 [P] [US2] Criar interfaces `ChamadoResumoResponse`, `ChamadoDetalheResponse`, `AbrirChamadoRequest`, `ConfirmarResolucaoRequest`, `ReabrirChamadoRequest`, `HistoricoChamadoResponse`, `AnexoResponse` e `NotificacaoResponse` em `frontend/src/app/core/models/chamado.model.ts`, `anexo.model.ts` e `notificacao.model.ts`
- [X] T021 [P] [US2] Implementar validador de arquivos (`png`, `jpg`, `jpeg`, `pdf`, `txt`; MIME `image/png`, `image/jpeg`, `application/pdf`, `text/plain`; tamanho `> 0` e `<= 5242880` bytes) em `frontend/src/app/shared/utils/file-validator.ts`
- [X] T022 [P] [US2] Implementar `ChamadoApiService` com `listar`, `buscarPorId`, `buscarPorProtocolo`, `listarHistorico`, `abrirComoSolicitante`, `confirmarResolucao` e `reabrir` em `frontend/src/app/core/services/chamado-api.service.ts`
- [X] T023 [P] [US2] Implementar `AnexoApiService` com `listar`, `upload(chamadoId, file)` (`FormData`) e `download(chamadoId, anexoId)` (`responseType: 'blob'`) em `frontend/src/app/core/services/anexo-api.service.ts`
- [X] T024 [P] [US2] Implementar `NotificacaoApiService` com `listar`, `marcarComoLida`, `marcarTodasComoLidas` e `naoLidasCount` reativo para o `ShellLayoutComponent` em `frontend/src/app/core/services/notificacao-api.service.ts`

### Telas & Testes do Solicitante (`US2`)

- [X] T025 [US2] Implementar `MeusChamadosPageComponent` (TELA 2 Figma: filtros por `termo`/protocolo, `status`, `prioridade`, botão `Filtrar` e `Limpar`, tabela paginada `size=20`, estados loading/vazio/erro e ações contextuais) em `frontend/src/app/features/solicitante/meus-chamados-page.component.ts`
- [X] T026 [US2] Implementar `AbrirChamadoPageComponent` (TELA 3 esquerda Figma: Reactive Form `titulo` obrigatório máx. 150, `categoriaId` carregando `GET /api/categorias?apenasAtivas=true`, `setor` obrigatório máx. 100, `prioridade` obrigatória, `equipamento` opcional máx. 120, `descricao` obrigatória, anexos opcionais, tratamento `400`/`409` e feedback de falha parcial de anexo preservando protocolo criado) em `frontend/src/app/features/solicitante/abrir-chamado-page.component.ts`
- [X] T027 [US2] Implementar `ChamadoDetalhePageComponent` (TELA 3 direita Figma: exibição completa de `ChamadoDetalheResponse`, linha do tempo `HistoricoChamadoResponse`, upload/download de anexos, e painel **Confirmar Resolvido** / **Reabrir Chamado** exigindo `motivo` obrigatório apenas para `SOLICITANTE` dono em `AGUARDANDO_CONFIRMACAO`, tratando `400`/`403`/`404`/`409`) em `frontend/src/app/features/chamados/chamado-detalhe-page.component.ts`
- [X] T028 [US2] Implementar `NotificacoesPageComponent` (filtro `apenasNaoLidas`, paginação, estado vazio, marcar individual, marcar todas como lidas e navegação para `/chamados/:id`) em `frontend/src/app/features/notificacoes/notificacoes-page.component.ts`
- [X] T029 [P] [US2] Criar testes unitários de validação de formulário/anexo e fluxo confirmar/reabrir em `frontend/src/app/features/solicitante/abrir-chamado-page.component.spec.ts`

### Verificação Prática da Fase 2

- **Comandos**: `cd frontend; npm test -- --watch=false; npm run build` + teste manual com `solicitante1@uea.edu.br` e `solicitante2@uea.edu.br` (`data.sql`).
- **Critério de Aprovação**: Abertura cria chamado com protocolo único e anexo `PNG`/`PDF`; filtro sem correspondência exibe lista vazia; tentativa de abrir chamado de outro solicitante ou ID inexistente trata `403`/`404`; reabertura bloqueia envio sem `motivo` e devolve chamado a `REABERTO`; confirmação altera para `CONCLUIDO`; contador de notificações reduz ao marcar leitura.

---

## Fase 3: Fluxos do Técnico e do Atendente — Fila, Assunção, Solução, Balcão e Encaminhamento (`US3`, `US4`)

**Goal**: Entregar a **US3** (`ATENDENTE`: abertura no balcão em nome de solicitante, edição e classificação/encaminhamento enquanto `ABERTO`) e a **US4** (`TECNICO`: fila priorizada filtrável, assunção concorrente com tratamento `409`, "Meus Atendimentos" e registro de diagnóstico/solução).

**Independent Test (`US3` & `US4`)**: Como `atendente@uea.edu.br`, buscar `SOL001`, cadastrar chamado no balcão, editar e encaminhar enquanto `ABERTO` e verificar bloqueio após assunção; como `tecnico1@uea.edu.br`, filtrar fila, assumir chamado (testando também `409` por concorrência) e registrar diagnóstico/solução enviando para `AGUARDANDO_CONFIRMACAO`.

### Contratos & Serviços Operacionais (`US3`, `US4`)

- [X] T030 [P] [US3] Adicionar DTOs `AbrirChamadoAtendenteRequest`, `AtualizarChamadoRequest` e `EncaminharChamadoRequest` em `frontend/src/app/core/models/chamado.model.ts` e métodos `abrirComoAtendente`, `atualizarEnquantoAberto` e `encaminhar` em `frontend/src/app/core/services/chamado-api.service.ts`
- [X] T031 [P] [US4] Adicionar DTO `RegistrarSolucaoRequest` em `frontend/src/app/core/models/chamado.model.ts` e métodos `listarFila`, `assumir` e `registrarSolucao` em `frontend/src/app/core/services/chamado-api.service.ts`
- [X] T032 [P] [US3] Criar método `buscarSolicitantesParaBalcao(termo, page)` (`GET /api/usuarios`) em `frontend/src/app/core/services/usuario-api.service.ts` sinalizando solicitantes com `ativo === false`

### Telas Operacionais & Testes (`US3`, `US4`)

- [X] T033 [US4] Implementar `FilaAtendimentoPageComponent` (TELA 4 Figma: `GET /api/chamados/fila` com filtros `prioridade`, `categoriaId`, `setor`, `equipeId`, paginação `size=20`, loading/empty states, botão **Assumir Chamado** para `TECNICO` com trava de clique e tratamento `409 Conflict` atualizando a fila automaticamente, além de atalhos de **Editar**/**Encaminhar** para `ATENDENTE` apenas em `ABERTO`) em `frontend/src/app/features/operacao/fila-atendimento-page.component.ts`
- [X] T034 [US4] Implementar `MeusAtendimentosPageComponent` para `TECNICO` (`GET /api/chamados?tecnicoId=<usuarioId>` com filtro por `status`, paginação e acesso direto ao registro de solução) em `frontend/src/app/features/operacao/meus-atendimentos-page.component.ts`
- [X] T035 [US4] Integrar em `ChamadoDetalhePageComponent` (e painel inline da TELA 4) o formulário **Registrar Diagnóstico e Solução** (`diagnostico` opcional, `solucao` obrigatória) visível apenas para `TECNICO` responsável em `EM_ATENDIMENTO`, tratando `400`/`403`/`404`/`409` em `frontend/src/app/features/chamados/chamado-detalhe-page.component.ts`
- [X] T036 [US3] Implementar `AbrirBalcaoPageComponent` para `ATENDENTE` (busca de solicitante por nome/matrícula ou matrícula direta <= 40, bloqueio visual de solicitante inativo, `titulo` <= 150, `categoriaId` ativa, `setor` <= 100, `prioridade`, `equipamento` <= 120, `descricao` e anexo opcional enquanto `ABERTO`, tratando `400`/`403`/`404`/`409`) em `frontend/src/app/features/operacao/abrir-balcao-page.component.ts`
- [X] T037 [US3] Implementar `EncaminharEditarChamadoComponent` para **Editar Dados (`PUT /api/chamados/{id}`)** e **Classificar e Encaminhar (`PATCH /api/chamados/{id}/encaminhar` com `categoriaId`, `prioridade`, `equipeId` opcional e `observacao`)** bloqueado fora de `ABERTO` e tratando `409` recarregando estado em `frontend/src/app/features/operacao/encaminhar-editar-chamado.component.ts`
- [X] T038 [P] [US4] Criar testes unitários da fila técnica (conflito `409` na assunção e obrigatoriedade de `solucao`) em `frontend/src/app/features/operacao/fila-atendimento-page.component.spec.ts`

### Verificação Prática da Fase 3

- **Comandos**: `cd frontend; npm test -- --watch=false; npm run build` + teste manual com `atendente@uea.edu.br`, `tecnico1@uea.edu.br` e `tecnico2@uea.edu.br`.
- **Critério de Aprovação**: Atendente cadastra chamado para `SOL001`, edita e encaminha para equipe enquanto `ABERTO`; após técnico assumir (`EM_ATENDIMENTO`), ações de edição/encaminhamento ficam bloqueadas (e eventual submissão concorrente exibe `409` sincronizando a tela); segunda aba com `tecnico2` tentando assumir o mesmo chamado recebe `409` e atualiza a fila; técnico responsável registra solução passando para `AGUARDANDO_CONFIRMACAO`.

---

## Fase 4: Fluxo do Administrador — Categorias (Proteção 409), Equipes, Usuários e Relatórios (`US5`)

**Goal**: Entregar a **US5** completa para o perfil `ADMIN`: CRUD de categorias com bloqueio visual e tratamento `409` oferecendo desativação direta, CRUD de equipes e usuários (campos condicionais por papel) e painel de indicadores/relatórios com exportação `PDF` e `CSV`.

**Independent Test (`US5`)**: Autenticar como `admin@uea.edu.br`, tentar excluir categoria `Hardware` (vinculada a chamados) confirmando alerta `409` e desativação imediata, criar/editar/alternar status de equipe e usuário (validando `409` para duplicidade), consultar KPIs e baixar relatórios `PDF` e `CSV`.

### Modelos & Serviços Administrativos (`US5`)

- [X] T039 [P] [US5] Criar interfaces `UsuarioResponse`, `CriarUsuarioRequest`, `AtualizarUsuarioRequest`, `AtualizarStatusRequest`, `EquipeRequest`, `EquipeResponse`, `CategoriaRequest`, `CategoriaResponse` e `IndicadoresRelatorioResponse` em `frontend/src/app/core/models/admin.model.ts` e `relatorio.model.ts`
- [X] T040 [P] [US5] Implementar `AdminApiService` cobrindo `/api/categorias` (`listar`, `criar`, `atualizar`, `ativar`, `desativar`, `excluir`), `/api/equipes` (`listar`, `criar`, `atualizar`, `alterarStatus`) e `/api/usuarios` (`listar`, `buscarPorId`, `criar`, `atualizar`, `alterarStatus`) em `frontend/src/app/core/services/admin-api.service.ts`
- [X] T041 [P] [US5] Implementar `RelatorioApiService` com `obterIndicadores(filtros)` e `exportar(formato, filtros)` (`responseType: 'blob'`) em `frontend/src/app/core/services/relatorio-api.service.ts`

### Telas Administrativas & Testes (`US5`)

- [X] T042 [US5] Implementar `CategoriasAdminPageComponent` (TELA 5 Figma: CRUD de categorias com `nome` obrigatório <= 100 e `equipeResponsavelId` de equipe ativa, toggle ativar/desativar, diálogo de confirmação na exclusão e **bloqueio visual + tratamento `409 Conflict` ao tentar excluir categoria vinculada oferecendo ação imediata "Desativar Categoria"**) em `frontend/src/app/features/admin/categorias-admin-page.component.ts`
- [X] T043 [P] [US5] Implementar `EquipesAdminPageComponent` (CRUD de equipes com `nome` <= 100 e `setor` <= 100 obrigatórios, ativação/desativação e tratamento `400`/`404`/`409`) em `frontend/src/app/features/admin/equipes-admin-page.component.ts`
- [X] T044 [US5] Implementar `UsuariosAdminPageComponent` (listagem paginada com filtros `papel`, `termo`, `ativo`; criação com `nome` <= 120, `matricula` <= 40, `email` válido <= 150, `senha` 6..100, `papel` obrigatório e campos condicionais: `setor` obrigatório/`contato` <= 60 para `SOLICITANTE`, `especialidade` obrigatória <= 120/`equipeId` ativa para `TECNICO`, `ramal` <= 30 para `ATENDENTE`; edição sem alterar matrícula/papel, ativação/desativação e tratamento `409` por matrícula/e-mail duplicado) em `frontend/src/app/features/admin/usuarios-admin-page.component.ts`
- [X] T045 [US5] Implementar `RelatoriosAdminPageComponent` (TELA 5 Figma: KPIs `totalChamados`, `concluidos`, `pendentes`, `totalReaberturas`, `taxaReaberturaPercentual`, `tempoMedioAtendimentoMinutos`, distribuições `porStatus`/`porPrioridade`/`porCategoria`/`porEquipe`, filtros com validação `dataInicio <= dataFim` e tratamento `400`, estados loading/vazio e download `PDF`/`CSV`) em `frontend/src/app/features/admin/relatorios-admin-page.component.ts`
- [X] T046 [P] [US5] Criar testes unitários de proteção `409` na exclusão de categoria vinculada, campos condicionais por papel em usuários e validação `dataInicio <= dataFim` em `frontend/src/app/features/admin/categorias-admin-page.component.spec.ts`

### Verificação Prática da Fase 4

- **Comandos**: `cd frontend; npm test -- --watch=false; npm run build` + teste manual com `admin@uea.edu.br`.
- **Critério de Aprovação**: Tentativa de excluir categoria `Hardware` exibe alerta `409` e botão "Desativar Categoria", que desativa sem perder histórico; cadastro de usuário/equipe valida campos condicionais e exibe erro `409` em matrícula/e-mail/nome duplicado; filtro invertido `dataInicio > dataFim` é bloqueado antes do envio; botões `Exportar PDF` e `Exportar CSV` baixam os arquivos corretamente.

---

## Fase 5: Dockerfile Multi-Stage do Frontend (Nginx) e Docker Compose Integrado (`db` + `backend` + `frontend`)

**Goal**: Empacotar o frontend Angular em container Nginx multi-stage fazendo proxy reverso de `/api/` para `backend:8080`, integrar os 3 serviços (`db`, `backend`, `frontend`) no `docker-compose.yml` na raiz e validar toda a stack em execução.

**Independent Test**: Subir `docker compose up -d --build` na raiz, confirmar os 3 serviços saudáveis em `docker compose ps`, abrir `http://localhost:4200` e executar login, abertura com anexo e exportação de relatório através do Nginx sem erros de rede/CORS.

- [X] T047 [P] Criar configuração Nginx com `client_max_body_size 10m;`, proxy reverso `location /api/ { proxy_pass http://backend:8080/api/; }` e fallback SPA `try_files $uri $uri/ /index.html;` em `frontend/nginx.conf`
- [X] T048 [P] Criar `frontend/Dockerfile` multi-stage (`node:22-alpine` executando `npm ci && npm run build` → `nginx:1.27-alpine` servindo os estáticos com `HEALTHCHECK` na porta `80`) em `frontend/Dockerfile`
- [X] T049 Atualizar `docker-compose.yml` na raiz integrando os 3 serviços (`db` PostgreSQL `16-alpine`, `backend` com `context: ./backend`, e `frontend` com `context: ./frontend`, porta `${FRONTEND_PORT:-4200}:80`, `depends_on: backend: condition: service_healthy`) preservando os volumes `pgdata` e `anexos_data`
- [X] T050 [P] Atualizar `.env.example` (`FRONTEND_PORT=4200`) e `README.md` na raiz documentando estrutura do monorepo (`backend/`, `frontend/`), comandos de desenvolvimento com proxy e execução Docker Compose com os 3 serviços
- [X] T051 Executar validação final end-to-end: `cd backend; .\mvnw.cmd test`, `cd frontend; npm test -- --watch=false; npm run build`, `docker compose config`, `docker compose up -d --build` e roteiro completo em [quickstart.md](quickstart.md)

### Verificação Prática da Fase 5

- **Comandos**: `docker compose config`, `docker compose up -d --build`, `docker compose ps`, `curl -fsS http://localhost:4200`.
- **Critério de Aprovação**: Containers `chamados-ti-postgres`, `chamados-ti-backend` e `chamados-ti-frontend` em estado `healthy`/`Up`; aplicação acessível em `http://localhost:4200` com proxy reverso `/api/` funcional para autenticação, upload/download de anexos (até 5 MB), fila/atendimento, proteção `409` de categorias e exportação PDF/CSV.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Fase 1** (`T001`–`T019`): Sem dependências anteriores — reorganiza o monorepo e constrói a fundação Angular + `US1`. **BLOQUEIA** as Fases 2, 3 e 4.
- **Fase 2** (`T020`–`T029` — `US2`), **Fase 3** (`T030`–`T038` — `US3`/`US4`) e **Fase 4** (`T039`–`T046` — `US5`): Dependem da conclusão e verificação da Fase 1; entre si podem ser executadas sequencialmente (recomendado: P1 → P2 → P3) ou em paralelo por desenvolvedores distintos, sincronizando apenas o `ChamadoDetalhePageComponent` entre Fase 2 (`T027`) e Fase 3 (`T035`).
- **Fase 5** (`T047`–`T051`): `T047`, `T048` e `T049` podem ser preparadas após Fase 1, mas a validação final (`T051`) depende das Fases 1–4 concluídas.

### User Story Coverage Matrix

| História de Usuário | Prioridade | Fase | Tarefas Vinculadas | Total |
| :--- | :---: | :---: | :--- | :---: |
| **US1** — Autenticação JWT em Memória, Sessão e RBAC | P1 | Fase 1 | `T010`–`T019` (+ Setup/Shared `T001`–`T009`) | 10 (+9 base) |
| **US2** — Portal do Solicitante (Abertura, Filtros, Detalhes, Notificações, Confirmar/Reabrir) | P1 | Fase 2 | `T020`–`T029` | 10 |
| **US3** — Balcão do Atendente (Abrir para terceiro, Editar e Encaminhar em `ABERTO`) | P2 | Fase 3 | `T030`, `T032`, `T036`, `T037` | 4 |
| **US4** — Operação Técnica (Fila, Assunção `409`, Meus Atendimentos, Solução) | P2 | Fase 3 | `T031`, `T033`, `T034`, `T035`, `T038` | 5 |
| **US5** — Administração (Categorias `409`, Equipes, Usuários, Relatórios PDF/CSV) | P3 | Fase 4 | `T039`–`T046` | 8 |
| **Infraestrutura Docker / Nginx / Compose** | Cross | Fase 5 | `T047`–`T051` | 5 |

---

## Parallel Opportunities

```text
Fase 1 (Base): T004 [P], T005 [P], T006 [P] em paralelo; depois T007 [P], T008 [P], T009 [P], T010 [P]; depois T012 [P], T013 [P], T014 [P], T016 [P], T017 [P].
Fase 2 (US2):  T020 [P], T021 [P], T022 [P], T023 [P], T024 [P] em paralelo antes das páginas T025–T028.
Fase 3 (US3/4): T030 [P], T031 [P], T032 [P] em paralelo antes das páginas T033–T037.
Fase 4 (US5):  T039 [P], T040 [P], T041 [P] em paralelo; páginas T042, T043 [P], T044, T045.
Fase 5 (Docker): T047 [P], T048 [P], T050 [P] em paralelo antes de T049 e T051.
```

## Implementation Strategy

- **MVP Inicial**: Fase 1 + Fase 2 (`US1` + `US2`) entregam acesso seguro em memória para todos os perfis e o ciclo essencial completo do solicitante.
- **Entrega Incremental**:
  1. Fase 1 → validar monorepo, testes do backend intactos e login/guards/interceptors.
  2. Fase 2 → validar abertura, listagem, anexos, notificações e confirmação/reabertura (`US2`).
  3. Fase 3 → validar fila, assunção concorrente `409`, solução e balcão (`US3` + `US4`).
  4. Fase 4 → validar CRUDs administrativos, proteção `409` em categorias e relatórios PDF/CSV (`US5`).
  5. Fase 5 → validar containerização Nginx + PostgreSQL + Backend em `docker compose up -d --build`.
