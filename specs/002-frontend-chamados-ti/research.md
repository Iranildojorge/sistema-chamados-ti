# Research & Architectural Decisions: Frontend Angular & Monorepo

**Feature**: `002-frontend-chamados-ti`  
**Date**: 2026-12-08  
**Reference Backend Spec**: [specs/001-chamados-suporte-ti/spec.md](../../001-chamados-suporte-ti/spec.md)

## 1. Alinhamento com os Contratos Reais do Backend

**Decision**: Consumir exclusivamente os endpoints reais implementados nos controllers Java sob `/api/*` e usar os nomes exatos de campos e enums dos DTOs (`br.edu.uea.chamados.dto.*` e `domain.enums.*`).

**Findings from Backend Inspection**:
- **Prefixo real das rotas**: Todos os controllers mapeiam `/api/...` (`/api/auth`, `/api/chamados`, `/api/chamados/{chamadoId}/anexos`, `/api/notificacoes`, `/api/usuarios`, `/api/equipes`, `/api/categorias`, `/api/relatorios`), e **não** `/api/v1/...` como constava em rascunho anterior da documentação.
- **Autenticação (`AuthController`)**:
  - `POST /api/auth/login` aceita `LoginRequest(login, senha)` (e-mail ou matrícula) e retorna `LoginResponse(accessToken, tokenType, expiresIn, usuarioId, nome, email, matricula, papel)`.
  - `GET /api/auth/me` retorna `UsuarioAutenticadoResponse(id, nome, matricula, email, papel, ativo)`.
  - `SecurityConfig` usa JWT HS256 stateless com claim `role` mapeada para `ROLE_<PAPEL>`.
- **Paginação (`PageResponse<T>` e `WebConfig`)**:
  - Padrão `page = 0`, `size = 20` (máximo `100`). Resposta: `{ content, page, size, totalElements, totalPages, first, last }`.
- **Peculiaridades descobertas nos Services**:
  - `UsuarioService.listar`: quando o usuário autenticado é `ATENDENTE`, o backend restringe a consulta automaticamente ao repositório de `Solicitante` filtrando apenas por `termo` (nome ou matrícula) e ignorando o parâmetro `ativo`. Portanto, no frontend ("Abrir no Balcão"), o seletor de solicitantes deve indicar visualmente eventuais solicitantes com `ativo === false` (impedindo seleção ou alertando que o backend retornará `409`).
  - `ChamadoService.classificarEEncaminhar`: `equipeId` é opcional no `EncaminharChamadoRequest`; quando omitido, o backend usa `categoria.getEquipeResponsavel()`. Se a categoria não tiver equipe padrão, o backend retorna `409 Conflict`.
  - `ChamadoService.atualizarDadosEnquantoAberto` e `classificarEEncaminhar`: exigem `status === ABERTO`; fora desse estado retornam `409 Conflict`.
  - `AnexoService`: aceita `multipart/form-data` com campo `file`, extensões `png`, `jpg`, `jpeg`, `pdf`, `txt`, MIME `image/png`, `image/jpeg`, `application/pdf`, `text/plain`, limite `5 MB` (`5242880` bytes). Upload bloqueado em `CONCLUIDO`, e para `ATENDENTE` apenas enquanto `ABERTO`, para `TECNICO` apenas se for o responsável em `EM_ATENDIMENTO`, e para `SOLICITANTE` apenas no próprio chamado não concluído.
  - `CategoriaService.excluir`: verifica `chamadoRepository.existsByCategoriaId(id)` e lança `BusinessConflictException` (`409 Conflict`) orientando usar `PATCH /api/categorias/{id}/desativar`.
  - `GlobalExceptionHandler` e `RestSecurityExceptionHandlers`: todas as respostas `400`, `401`, `403`, `404`, `409` e `500` seguem o formato `ApiErrorResponse(timestamp, status, error, message, path, fieldErrors)` com `fieldErrors: [{ field, message }]`.

**Rationale**: Evitar qualquer divergência de contrato entre Angular e Spring Boot na fase de implementação.

**Alternatives considered**: Alterar rotas no backend para `/api/v1` — rejeitado para preservar integralmente a API e as specs do backend sem modificações.

---

## 2. Reorganização do Monorepositório (Preservando Git e Spec-Kit)

**Decision**: Mover os arquivos da API atual (`pom.xml`, `src/`, `mvnw`, `mvnw.cmd`, `.mvn/`, `Dockerfile`) para `backend/` via `git mv`, criar `frontend/` para o projeto Angular sem inicializar repositório Git interno (`--skip-git`), e manter `.git/`, `.specify/`, `.agents/`, `specs/`, `docs/`, `.gitignore`, `.env.example`, `README.md` e `docker-compose.yml` na raiz.

**Rationale**:
- Mantém histórico Git único e contínuo para todo o sistema (`git mv` preserva rastreabilidade).
- Evita submódulos/repositórios aninhados em `frontend/` conforme requisito explícito.
- Mantém `.specify/`, `specs/` e `docker-compose.yml` centralizados na raiz para orquestração única.

**Alternatives considered**: Manter backend na raiz e colocar apenas `frontend/` em subpasta — rejeitado pois o usuário definiu explicitamente a separação simétrica `backend/` e `frontend/`.

---

## 3. Arquitetura Angular Standalone, Estado em Memória e Roteamento

**Decision**: Utilizar Angular (versão estável CLI compatível com Node `v26.13.0` / npm `11.20.0`, standalone components por padrão sem `NgModule`), `provideRouter` com lazy loading por perfil, `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))`, Reactive Forms tipados e `signal()`/`computed()` para estado de sessão em memória e estado de interface.

**Rationale**:
- Armazenamento exclusivo em memória (`AuthStore` / `AuthService` usando Signals privados, sem `localStorage`, `sessionStorage` ou cookies) atende estritamente o requisito de segurança da sessão JWT.
- Interceptors funcionais permitem:
  1. Anexar `Authorization: Bearer <token>` em toda chamada `/api/**` (exceto `/api/auth/login`).
  2. Tratar globalmente `401` (limpar sessão em memória e redirecionar para `/login` quando ocorrer fora da própria tela de login) e padronizar extração de `ApiErrorResponse` (`400`, `403`, `404`, `409`) para os componentes.
- Guards funcionais (`authGuard`, `roleGuard`, `guestGuard`) garantem isolamento de rotas por papel (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`).

**Alternatives considered**:
- NgRx Store completo: descartado por excesso de boilerplate para o escopo de 5 jornadas; Angular Signals em serviços por domínio oferece reatividade nativa, simples e testável.
- `localStorage` para persistir sessão entre F5: explicitamente proibido pelo requisito de JWT em memória.

---

## 4. Integração de Rede (Dev Proxy e Nginx em Produção)

**Decision**:
- **Desenvolvimento local**: configurar `frontend/proxy.conf.json` redirecionando `/api` (`"/api/**"`) para `http://localhost:8080` (`changeOrigin: false`, `secure: false`), configurado no `angular.json` (`serve.options.proxyConfig`), permitindo que o frontend em `http://localhost:4200` chame `/api/...` na mesma origem sem necessidade de alterar CORS no `SecurityConfig` do backend.
- **Produção em Container**: Dockerfile multi-stage (`node:22-alpine` para `npm ci && npm run build` → `nginx:1.27-alpine` servindo os arquivos estáticos e aplicando `nginx.conf` com:
  - `client_max_body_size 10m;` (alinhado ao `spring.servlet.multipart.max-request-size=10MB` e arquivos de até `5MB`);
  - `location /api/ { proxy_pass http://backend:8080/api/; ... }` encaminhando headers `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`;
  - `location / { try_files $uri $uri/ /index.html; }` para suportar roteamento SPA do Angular Router.
- **Docker Compose na raiz**: orquestrar 3 serviços: `db` (PostgreSQL 16-alpine), `backend` (build `./backend`, antigo serviço `api` renomeado para `backend` para alinhamento exato com o proxy Nginx e especificação) e `frontend` (build `./frontend`, porta `${FRONTEND_PORT:-4200}:80`, `depends_on: backend: condition: service_healthy`).

**Rationale**: Mesma URL relativa (`/api/...`) funciona de forma idêntica em desenvolvimento (`ng serve` + proxy) e produção (Nginx + container `backend`), sem código condicional por ambiente nem alterações de segurança no backend.

**Alternatives considered**: Habilitar CORS amplo no backend e apontar `environment.prod.ts` para porta `8080` externa — rejeitado porque exporia CORS desnecessariamente e quebraria a topologia de proxy reverso solicitada.

---

## 5. Design System Extraído do Protótipo Figma

**Decision**: Adotar os tokens visuais extraídos diretamente do arquivo Figma `rME8wkiDORsIZiAWOsudFf` (sem dependência pesada de biblioteca UI externa, usando CSS tokens próprios reutilizáveis):
- **Tipografia**: `Inter` (Regular `400`, SemiBold `600`, Bold `700`), base `14px`, títulos `18px`–`22px`.
- **Paleta Principal**: Primária `#2563EB` (Royal Blue), Texto primário `#0F172A` / `#1E293B`, Texto secundário `#475569` / `#64748B`, Fundo página `#F8FAFC`, Superfície cards `#FFFFFF`, Bordas `#CBD5E1` / `#E2E8F0`, Sidebar/realce `#F1F5F9`.
- **Badges de Status/Feedback**:
  - Informativo / `ABERTO` / `EM_ATENDIMENTO`: fundo `#DBEAFE`, texto `#1E40AF`
  - Alerta / `AGUARDANDO_CONFIRMACAO` / `REABERTO` / Prioridade `ALTA`: fundo `#FFEDD5`, texto `#9A3412`
  - Sucesso / `CONCLUIDO` / Ativo: fundo `#DCFCE7`, texto `#166534` / `#16A34A`
- **Layout Shell**: Topbar fixa (`55px`) com marca `HelpDesk TI` + badge de perfil e botão `Sair` + Sidebar lateral (`220px`) com navegação específica por papel + área de conteúdo fluida com cards (`border-radius: 8px`–`12px`).

**Rationale**: Fiel às 5 telas do Figma (`TELA 1` a `TELA 5`), leve no bundle de produção e direto para estilização consistente de estados de carregamento, vazio, erro e modais de confirmação.
