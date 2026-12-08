# Implementation Plan: Frontend Web Angular & Organização em Monorepositório

**Branch**: `002-frontend-chamados-ti` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)  
**Input**: Feature specification from [specs/002-frontend-chamados-ti/spec.md](spec.md), contratos reais inspecionados nos controllers/DTOs/OpenAPI do backend e protótipo Figma (`node-id=3-383`).

## Summary

Reorganizar o repositório atual em um **monorepositório único** (`backend/` com a API Spring Boot existente + `frontend/` com a aplicação Angular standalone, preservando `.git/`, `.specify/`, `.agents/`, `specs/` e `docs/` na raiz, sem segundo `.git` em `frontend/`), utilizando **Angular** (standalone components, Angular Router com lazy loading e guards funcionais, Reactive Forms, `HttpClient` com interceptors funcionais e Signals para estado em memória). A comunicação usa caminhos relativos `/api/*` via `proxy.conf.json` em desenvolvimento (`http://localhost:8080`) e proxy reverso Nginx em produção (`http://backend:8080/api/`), com deploy containerizado integrado na raiz via `docker-compose.yml` para os 3 serviços (`db`, `backend`, `frontend`).

## Technical Context

**Language/Version**: TypeScript / Angular (CLI estável compatível com Node `v26.13.0` e npm `11.20.0` verificados localmente; standalone components sem `NgModule`). Backend preservado em Java 21 + Spring Boot `3.5.16` dentro de `backend/`.  
**Primary Dependencies**:
- `@angular/core`, `@angular/common`, `@angular/router`, `@angular/forms` (Reactive Forms), `@angular/common/http` (`HttpClient` + `withInterceptors`)
- RxJS para fluxos assíncronos HTTP e tratamento de blobs (download de anexos e exportação PDF/CSV)
- Nginx `1.27-alpine` + Node `22-alpine` no build multi-stage de produção (`frontend/Dockerfile`)
- Design tokens CSS próprios alinhados ao protótipo Figma (`Inter`, paleta `#2563EB` / `#0F172A` / `#F8FAFC`)

**Storage**:
- Sessão JWT (`accessToken` + `SessaoUsuario`) armazenada **exclusivamente em memória** (Angular Signals em `AuthService` — zero uso de `localStorage` ou `sessionStorage`)
- Persistência de domínio delegada integralmente à API Spring Boot (`PostgreSQL 16` em `prod`, `H2` em `dev`)

**Testing**: Jasmine/Karma ou runner padrão gerado pelo Angular CLI (`npm test -- --watch=false`) cobrindo `AuthService`, `authInterceptor`/`errorInterceptor`, guards, validações de Reactive Forms, mapeamento `ApiErrorResponse` (`400`, `401`, `403`, `404`, `409`) e fluxos principais dos componentes; mais `npm run build` para validação de tipagem e bundle; backend preservado testável via `backend/mvnw.cmd test`.  
**Target Platform**: Navegadores web modernos (desktop e responsivo) em desenvolvimento (`ng serve` na porta `4200`) e container Docker Nginx (`frontend` na porta `80` mapeada para `${FRONTEND_PORT:-4200}:80`).  
**Project Type**: Web application (Monorepo `backend/` + `frontend/`).  
**Performance Goals**: Navegação lazy-loaded por perfil, paginação server-side alinhada ao backend (`page=0`, `size=20`), prevenção de envios duplicados via estado de `submitting` nos formulários e respostas instantâneas de validação reativa no cliente.  
**Constraints**:
- Preservar integralmente `specs/001-chamados-suporte-ti/`, `.git/`, `.specify/`, `.agents/` e `docs/` na raiz;
- Não criar um segundo `.git/` dentro de `frontend/`;
- Consumir estritamente os contratos reais sob `/api/*` (`AuthController`, `ChamadoController`, `AnexoController`, `NotificacaoController`, `UsuarioController`, `EquipeController`, `CategoriaController`, `RelatorioController`);
- Nginx configurado com `client_max_body_size 10m` para suportar anexos de até `5 MB` e fallback SPA (`try_files $uri $uri/ /index.html`);
- Tratamento explícito de estados de carregamento, lista vazia, validação reativa e erros HTTP `400`, `401`, `403`, `404` e `409`.

**Scale/Scope**: 5 histórias de usuário (`US1`–`US5`), 5 telas principais mapeadas ao Figma (`TELA 1`–`TELA 5`), 4 perfis RBAC (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`), 14 rotas funcionais e 8 serviços de domínio/API no frontend.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

> **Nota sobre `.specify/memory/constitution.md`**: O arquivo permanece com o template padrão não ratificado. Os portões abaixo verificam aderência às regras do projeto, da especificação `002-frontend-chamados-ti`, da preservação de `001-chamados-suporte-ti` e das restrições explícitas do `/speckit-plan`:

| Gate / Diretriz Arquitetural | Pré-Phase 0 | Pós-Phase 1 | Evidência |
| :--- | :---: | :---: | :--- |
| Preservação das specs do backend (`001-chamados-suporte-ti`) e histórico Git único | PASS | PASS | Reorganização via `git mv` para `backend/`, zero alteração em `specs/001-*`, `--skip-git` em `frontend/` |
| Alinhamento integral com controllers, DTOs, endpoints `/api/*` e RBAC reais | PASS | PASS | Mapeado em [research.md](research.md), [data-model.md](data-model.md) e [frontend-api-integration.md](contracts/frontend-api-integration.md) |
| JWT em memória + proteção de rotas por papel + tratamento `400/401/403/404/409` | PASS | PASS | Especificado em `AuthService`, interceptors e [routes-and-ui-contracts.md](contracts/routes-and-ui-contracts.md) |
| Proxy local (`/api/**` → `8080`) e Nginx em produção (`/api/` → `http://backend:8080/api/`) | PASS | PASS | Desenhado em [research.md](research.md) e validado em [quickstart.md](quickstart.md) |
| Estrutura em 5 fases conforme solicitado | PASS | PASS | Detalhado na seção "Plano de Execução em 5 Fases" abaixo |

## Project Structure

### Documentation (this feature)

```text
specs/002-frontend-chamados-ti/
├── plan.md                                  # Este documento (/speckit-plan)
├── research.md                              # Fase 0: contratos reais, decisões Angular, proxy, Docker e tokens Figma
├── data-model.md                            # Fase 1: modelos TypeScript espelhados nos DTOs/enums Java e matriz de ações
├── quickstart.md                            # Fase 1: guia de execução dev, Docker Compose e roteiro E2E
├── contracts/
│   ├── frontend-api-integration.md          # Fase 1: endpoints reais /api/* e política HTTP 400/401/403/404/409
│   └── routes-and-ui-contracts.md           # Fase 1: mapa Angular Router, guards e Shell por papel
├── checklists/
│   └── requirements.md                      # Checklist de qualidade da spec
└── tasks.md                                 # Gerado na próxima etapa (/speckit-tasks)
```

### Source Code (repository root — Monorepo)

```text
chamados-ti-api/                             # Raiz única do repositório Git (.git preservado aqui)
├── .git/
├── .specify/
├── .agents/
├── docs/
├── specs/
│   ├── 001-chamados-suporte-ti/             # Specs do backend preservadas intactas
│   └── 002-frontend-chamados-ti/            # Specs e plano do frontend
├── .env.example                             # Atualizado com FRONTEND_PORT=4200
├── .gitignore                               # Atualizado para ignorar frontend/node_modules, frontend/dist, .angular
├── README.md                                # Atualizado com instruções do monorepo full-stack
├── docker-compose.yml                       # Orquestração dos 3 serviços: db, backend, frontend
├── backend/                                 # API Spring Boot movida para cá (sem alterar lógica/contratos)
│   ├── .mvn/
│   ├── src/
│   ├── Dockerfile
│   ├── mvnw
│   ├── mvnw.cmd
│   └── pom.xml
└── frontend/                                # Aplicação Angular standalone (sem .git interno)
    ├── angular.json
    ├── package.json
    ├── proxy.conf.json                      # /api/** -> http://localhost:8080
    ├── nginx.conf                           # Proxy reverso /api/ -> http://backend:8080/api/ + SPA fallback
    ├── Dockerfile                           # Multi-stage: node build -> nginx-alpine
    └── src/
        ├── index.html
        ├── styles.css                       # Tokens do Figma + classes globais (cards, badges, tabelas, botões)
        └── app/
            ├── app.component.ts
            ├── app.config.ts                # provideRouter + provideHttpClient(withInterceptors(...))
            ├── app.routes.ts                # Rotas com lazy loading e guards
            ├── core/
            │   ├── models/                  # Enums, DTOs, PageResponse, ApiErrorResponse
            │   ├── auth/                    # AuthService (JWT em memória), authGuard, roleGuard, guestGuard
            │   ├── interceptors/            # authInterceptor (Bearer) e errorInterceptor (401/400/403/404/409)
            │   └── services/                # ChamadoApiService, AnexoApiService, NotificacaoApiService, AdminApiService, RelatorioApiService
            ├── shared/
            │   ├── components/              # ShellLayoutComponent, StatusBadgeComponent, PrioridadeBadgeComponent, LoadingStateComponent, EmptyStateComponent, ErrorBannerComponent, PaginationComponent, ConfirmDialogComponent
            │   └── utils/                   # form-error-mapper.ts (fieldErrors -> FormGroup), file-validator.ts
            └── features/
                ├── auth/                    # LoginPageComponent, ForbiddenPageComponent, NotFoundPageComponent
                ├── solicitante/             # MeusChamadosPageComponent, AbrirChamadoPageComponent
                ├── chamados/                # ChamadoDetalhePageComponent (detalhes, anexos, histórico, confirmar/reabrir, editar/encaminhar, solução)
                ├── notificacoes/            # NotificacoesPageComponent
                ├── operacao/                # FilaAtendimentoPageComponent, MeusAtendimentosPageComponent, AbrirBalcaoPageComponent
                └── admin/                   # CategoriasAdminPageComponent, EquipesAdminPageComponent, UsuariosAdminPageComponent, RelatoriosAdminPageComponent
```

**Structure Decision**: Monorepo simétrico com `backend/` e `frontend/` na raiz do repositório Git existente. Toda a base Java (`pom.xml`, `src/`, `mvnw`, `mvnw.cmd`, `.mvn/`, `Dockerfile`) é movida para `backend/` preservando intactos os testes, endpoints `/api/*` e histórico Git; o projeto Angular é criado em `frontend/` sem repositório Git próprio.

---

## Plano de Execução em 5 Fases

### Fase 1 — Reorganização do Monorepo, Base Angular, Layout/Menu por Perfil e Autenticação JWT em Memória (`US1`)
- Mover via `git mv` os artefatos da API (`pom.xml`, `src`, `mvnw`, `mvnw.cmd`, `.mvn`, `Dockerfile`) para `backend/`, garantindo que `backend/mvnw.cmd test` continue passando sem alterações na API.
- Atualizar `.gitignore` na raiz para cobrir `frontend/node_modules/`, `frontend/dist/`, `frontend/.angular/` e manter `specs/`, `.specify/`, `docs/` e `.git/` na raiz.
- Gerar a aplicação Angular standalone em `frontend/` (`--skip-git --style=css --ssr=false`) e configurar `proxy.conf.json` (`/api/**` → `http://localhost:8080`).
- Criar `core/models` espelhando todos os enums e DTOs reais do backend, `AuthService` (armazenamento exclusivo em memória via Signals), `authInterceptor` (injeção de `Authorization: Bearer`), `errorInterceptor` (tratamento global `401` limpando memória + normalização de `ApiErrorResponse` para `400/403/404/409`), `authGuard`, `roleGuard` e `guestGuard`.
- Implementar componentes compartilhados (`ShellLayoutComponent` com Topbar + Sidebar dinâmica por papel conforme `TELA 2/4/5`, `LoadingState`, `EmptyState`, `ErrorBanner`, `Pagination`, `StatusBadge`, `PrioridadeBadge`), `LoginPageComponent` (`TELA 1`), `ForbiddenPageComponent` (`403`) e `NotFoundPageComponent` (`404`).

### Fase 2 — Fluxo do Solicitante (`US2`)
- Implementar `ChamadoApiService`, `AnexoApiService` e `NotificacaoApiService` integrados aos endpoints reais `/api/chamados`, `/api/chamados/{id}/anexos` e `/api/notificacoes`.
- Implementar `MeusChamadosPageComponent` (`TELA 2`): filtros por termo/protocolo, status e prioridade, tabela paginada (`size = 20`), estados de carregamento/lista vazia e ações contextuais por status.
- Implementar `AbrirChamadoPageComponent` (`TELA 3` esquerda): formulário reativo (`titulo`, `categoriaId` carregando apenas `apenasAtivas=true`, `setor`, `prioridade`, `equipamento` opcional, `descricao` e seleção de anexos válidos `PNG/JPG/JPEG/PDF/TXT <= 5 MB`), tratamento de `fieldErrors` (`400`) e envio sequencial de anexos pós-criação.
- Implementar `ChamadoDetalhePageComponent` (`TELA 3` direita + linha do tempo): visualização completa do chamado, histórico cronológico (`HistoricoChamadoResponse`), upload/download autenticado de anexos, e painel de **Confirmar Resolvido** / **Reabrir Chamado** (com `motivo` obrigatório) exclusivo para `SOLICITANTE` dono quando `AGUARDANDO_CONFIRMACAO`, tratando `400`, `403`, `404` e `409`.
- Implementar `NotificacoesPageComponent` e contador reativo de notificações não lidas na sidebar (`Notificações (N)`), com filtro de não lidas, marcar individual e marcar todas como lidas.

### Fase 3 — Fluxos do Técnico e do Atendente (`US3` e `US4`)
- Implementar `FilaAtendimentoPageComponent` (`TELA 4`): consumo de `GET /api/chamados/fila` com filtros (`prioridade`, `categoriaId`, `setor`, `equipeId`), paginação, loading/empty states e ações diferenciadas por papel:
  - Para `TECNICO`: botão **Assumir Chamado** (`PATCH /api/chamados/{id}/assumir`) com trava de submissão, tratamento de `409 Conflict` (dupla atribuição) e atualização automática da fila.
  - Para `ATENDENTE`: ações **Editar** e **Classificar / Encaminhar** visíveis/habilitadas apenas enquanto `status === 'ABERTO'`.
- Implementar `MeusAtendimentosPageComponent` (visão do `TECNICO` via `GET /api/chamados?tecnicoId=...`) e o formulário de **Registrar Diagnóstico e Solução** (`PATCH /api/chamados/{id}/solucao` com `diagnostico` opcional e `solucao` obrigatória) em `ChamadoDetalhePageComponent` / painel inline (`TELA 4`) para chamados `EM_ATENDIMENTO` do técnico responsável, tratando `400`, `403`, `404` e `409`.
- Implementar `AbrirBalcaoPageComponent` para `ATENDENTE` (`POST /api/chamados/atendente`): busca de solicitantes via `GET /api/usuarios?termo=...`, indicação visual para solicitantes inativos, seleção por `solicitanteId` ou `matriculaSolicitante`, abertura com anexo opcional e fluxos modais/painéis de **Editar Chamado** (`PUT /api/chamados/{id}`) e **Classificar e Encaminhar** (`PATCH /api/chamados/{id}/encaminhar`, com equipe padrão da categoria ou equipe explícita e tratamento `409` caso status tenha mudado).

### Fase 4 — Fluxo do Administrador: Cadastros e Relatórios (`US5`)
- Implementar `AdminApiService` e `RelatorioApiService` para `/api/categorias`, `/api/equipes`, `/api/usuarios` e `/api/relatorios`.
- Implementar `CategoriasAdminPageComponent` (`TELA 5`): listagem, criação, edição, ativação/desativação e exclusão com diálogo de confirmação, **bloqueio visual e tratamento explícito de HTTP `409 Conflict`** na exclusão de categoria com chamados vinculados oferecendo botão imediato **"Desativar Categoria"** (`PATCH /api/categorias/{id}/desativar`).
- Implementar `EquipesAdminPageComponent`: listagem, criação, edição e alternância ativo/inativo (`PATCH /api/equipes/{id}/status`) com tratamento `400`/`409`.
- Implementar `UsuariosAdminPageComponent`: listagem paginada com filtros (`papel`, `termo`, `ativo`), formulário reativo de criação com campos condicionais por papel (`SOLICITANTE`: `setor`/`contato`; `TECNICO`: `especialidade`/`equipeId`; `ATENDENTE`: `ramal`; `ADMIN`), edição sem alterar matrícula/papel, ativação/desativação e tratamento `409` (matrícula/e-mail duplicado).
- Implementar `RelatoriosAdminPageComponent` (`TELA 5`): cards de KPIs (`totalChamados`, `concluidos`, `pendentes`, `totalReaberturas`, `taxaReaberturaPercentual`, `tempoMedioAtendimentoMinutos`), tabelas/barras de distribuição (`porStatus`, `porPrioridade`, `porCategoria`, `porEquipe`), filtros com validação `dataInicio <= dataFim` (`400`), estados loading/empty e exportação em `PDF` e `CSV` via blob download.

### Fase 5 — Containerização Frontend (Nginx) e Docker Compose Integrado na Raiz
- Criar `frontend/nginx.conf` com proxy reverso `/api/` → `http://backend:8080/api/`, `client_max_body_size 10m` e fallback SPA `try_files $uri $uri/ /index.html`.
- Criar `frontend/Dockerfile` multi-stage (`node:22-alpine` executando build de produção → `nginx:1.27-alpine` servindo os estáticos e healthcheck HTTP).
- Atualizar `docker-compose.yml` na raiz integrando os **3 serviços** (`db` PostgreSQL `16-alpine`, `backend` build `./backend` preservando volumes `pgdata`/`anexos_data` e healthchecks, e `frontend` build `./frontend` dependendo da saúde do `backend`), além de atualizar `.env.example` e `README.md`.
- Validar testes do backend (`backend/mvnw.cmd test`), testes unitários e build de produção do frontend (`npm test -- --watch=false && npm run build`) e subida integrada (`docker compose config` / `docker compose up -d --build`).

## Complexity Tracking

Nenhuma violação arquitetural ou exceção aos portões identificados.
