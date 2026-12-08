# Implementation Plan: API de Abertura e Acompanhamento de Chamados de Suporte de TI

**Branch**: `001-chamados-suporte-ti` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-chamados-suporte-ti/spec.md` e requisitos arquiteturais definidos via `/speckit-plan`.

## Summary

Implementar na raiz do repositório (preservando `.specify/`, `.agents/`, `specs/` e `docs/`) uma API RESTful em **Java 21** com **Spring Boot 3.5.16** e **Maven Wrapper** no pacote base `br.edu.uea.chamados` para gestão completa de chamados de suporte de TI. A arquitetura em camadas (`controller`, `service`, `repository`, `domain`, `dto`, `security`, `event`, `exception`, `config`) incorpora os padrões **Repository**, **Service**, **DTO (Java `record`)** e **Observer (`ApplicationEventPublisher` + `@EventListener`)**, modelagem JPA com `UUID`, enums `STRING`, relacionamentos `@ManyToOne(fetch = FetchType.LAZY)` sem `CascadeType.REMOVE` e sem `@Data` em entidades, proteção concorrente contra dupla atribuição, filtros dinâmicos com `JpaSpecificationExecutor` e paginação no banco (`page=0`, `size=20`), autenticação JWT via Spring Security OAuth2 Resource Server / JOSE (`HS256`) com RBAC (`SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN`), Swagger/OpenAPI (`springdoc-openapi-starter-webmvc-ui`), exportação de relatórios (`PDF` e `CSV`), perfil `dev` (H2 + `data.sql`) e perfil `prod` (PostgreSQL + Docker Compose).

## Technical Context

**Language/Version**: Java 21 LTS (verificado localmente: OpenJDK Corretto `21.0.13`) + Maven Wrapper (`mvnw` / `mvnw.cmd`, Maven 3.9.x)

**Primary Dependencies**:
- `spring-boot-starter-parent:3.5.16`
- `spring-boot-starter-web` (Spring Web MVC)
- `spring-boot-starter-data-jpa` (Hibernate 6 / Spring Data JPA + `Specification`)
- `spring-boot-starter-validation` (Jakarta Bean Validation)
- `spring-boot-starter-security` + `spring-boot-starter-oauth2-resource-server` (Spring Security 6 + Nimbus JOSE `JwtEncoder`/`JwtDecoder` HS256)
- `org.springdoc:springdoc-openapi-starter-webmvc-ui:2.10.1` (Swagger UI / OpenAPI 3)
- `org.projectlombok:lombok` (apenas `@Getter`, `@Setter`, `@NoArgsConstructor`, `@RequiredArgsConstructor`, etc. — **nunca `@Data` em entidades JPA**)
- `com.github.librepdf:openpdf:3.0.5` (exportação de relatórios em PDF; CSV gerado nativamente em UTF-8)

**Storage**:
- Perfil `dev`: H2 em memória (`MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE`) + `src/main/resources/data.sql` com massa inicial para todos os papéis (`ADMIN`, `ATENDENTE`, `TECNICO`, `SOLICITANTE`)
- Perfil `prod`: PostgreSQL `16-alpine` com `spring.jpa.hibernate.ddl-auto=${JPA_DDL_AUTO:update}` (suportando `update` ou `validate`)
- Anexos: metadados na tabela `anexos` e binários em diretório configurável (`app.storage.anexos-dir`, montado em volume Docker em `prod`)

**Testing**: JUnit 5, Mockito, `spring-boot-starter-test`, `spring-security-test` (MockMvc), testes unitários de máquina de estados/serviços, testes integrados de `Specification`, Observer (`Notificacao`), concorrência de assunção (`409`) e RBAC (`401`/`403`) com H2

**Target Platform**: JVM 21 (execução local Windows/Linux via Maven Wrapper e container Linux `eclipse-temurin:21-jre-alpine` via Docker Compose)

**Project Type**: web-service (API RESTful Spring Boot)

**Performance Goals**: Consultas filtradas e fila paginadas executadas integralmente no banco de dados (`page=0`, `size=20`), atendendo `SC-006` (< 3 segundos em bases com até 10.000 chamados) com índices compostos em `chamados` e `notificacoes`

**Constraints**:
- Preservar integralmente a estrutura do Spec Kit (`.specify/`, `.agents/`, `specs/`) e `docs/` na raiz do repositório
- `UUID` em todas as entidades; `@Enumerated(EnumType.STRING)` em todos os enums
- `@ManyToOne(fetch = FetchType.LAZY)` sem `CascadeType.REMOVE` e sem `@Data` em entidades JPA
- Zero dupla atribuição sob concorrência (`@Version` + `@Lock(LockModeType.PESSIMISTIC_WRITE)`)
- Respostas globais de erro padronizadas para `400`, `401`, `403`, `404` e `409`

**Scale/Scope**: 15 histórias de usuário (`US1`–`US15`, cobrindo `H1`–`H12` + Auth/RBAC + Filtros Dinâmicos + Notificações Observer), 11 classes de entidade JPA (1 base abstrata `Usuario` + 10 entidades concretas), 8 grupos de endpoints REST (`/api/v1/**`), 23 requisitos funcionais (`FR-001`–`FR-023`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

> **Observação sobre `.specify/memory/constitution.md`**: O arquivo `.specify/memory/constitution.md` ainda contém o template padrão não ratificado (placeholders). Até eventual ratificação via `/speckit-constitution`, os portões abaixo foram verificados contra os princípios vinculantes da especificação (`spec.md`), do documento da disciplina (`docs/Projeto Prático Final v2.pdf`) e das diretrizes arquiteturais do `/speckit-plan`:

| Gate / Regra Arquitetural | Pré-Phase 0 | Pós-Phase 1 | Evidência nos Artefatos |
| :--- | :---: | :---: | :--- |
| Arquitetura em camadas (`Controller`, `Service`, `Repository`, `Model/Domain`) | PASS | PASS | Estrutura de pacotes em `br.edu.uea.chamados` |
| Mínimo 4 padrões de projeto (`Repository`, `Service`, `DTO`, `Observer`) | PASS | PASS | `JpaRepository`, `@Service`, `record` DTOs, `ApplicationEventPublisher` + `@EventListener` |
| Regras estritas JPA (`UUID`, `EnumType.STRING`, `ManyToOne LAZY`, sem `CascadeType.REMOVE`, sem `@Data`) | PASS | PASS | Formalizado em [data-model.md](data-model.md) e [research.md](research.md) |
| Segurança JWT (OAuth2 Resource Server / JOSE) e RBAC para 4 papéis | PASS | PASS | Matriz RBAC em [rest-api-contracts.md](contracts/rest-api-contracts.md) e decisão HS256 em [research.md](research.md) |
| Filtros dinâmicos (`Specification`) + paginação no banco (`page=0`, `size=20`) | PASS | PASS | `ChamadoSpecification` + `PageResponse` em [rest-api-contracts.md](contracts/rest-api-contracts.md) |
| Tratamento global de exceções (`400`, `401`, `403`, `404`, `409`) | PASS | PASS | `ApiErrorResponse` + tabela de status em [rest-api-contracts.md](contracts/rest-api-contracts.md) |
| Swagger/OpenAPI + `data.sql` (`dev`) + PostgreSQL/Docker Compose (`prod`) | PASS | PASS | [openapi.yaml](contracts/openapi.yaml), [data-model.md](data-model.md), [quickstart.md](quickstart.md) |
| Preservação do Spec Kit na raiz atual | PASS | PASS | Raiz Maven coexistindo com `.specify/`, `.agents/`, `specs/` e `docs/` |

**Resultado do Gate**: **APROVADO** (0 violações pendentes).

## Project Structure

### Documentation (this feature)

```text
specs/001-chamados-suporte-ti/
├── spec.md                              # Especificação funcional (15 US, FR-001..FR-023)
├── plan.md                              # Este plano de implementação (6 fases)
├── research.md                          # Decisões técnicas e compatibilidade de versões
├── data-model.md                        # Modelo JPA, relacionamentos, máquina de estados e seed
├── quickstart.md                        # Guia de execução e validação (dev H2 e prod Docker)
├── checklists/
│   └── requirements.md                  # Checklist de qualidade da especificação
├── contracts/
│   ├── rest-api-contracts.md            # Matriz de endpoints, RBAC, DTOs e erros padronizados
│   └── openapi.yaml                     # Contrato OpenAPI 3.0.3
└── tasks.md                             # Será gerado em /speckit-tasks (NÃO criado aqui)
```

### Source Code (repository root)

```text
chamados-ti-api/
├── .agents/                             # Preservado (Spec Kit skills)
├── .specify/                            # Preservado (Spec Kit metadata/templates/scripts)
├── specs/                               # Preservado (Especificações e planos)
├── docs/                                # Preservado (PDFs e diagrama de domínio)
├── .mvn/
│   └── wrapper/
│       └── maven-wrapper.properties     # Maven Wrapper (Maven 3.9.x)
├── mvnw                                 # Script Maven Wrapper (Linux/macOS/Docker)
├── mvnw.cmd                             # Script Maven Wrapper (Windows)
├── pom.xml                              # Projeto Maven Spring Boot 3.5.16 + Java 21
├── Dockerfile                           # Build multi-stage (Temurin 21 JDK -> JRE)
├── docker-compose.yml                   # Orquestração PostgreSQL 16 + API (perfil prod)
├── .env.example                         # Variáveis de ambiente documentadas (JWT_SECRET, DB, etc.)
├── .gitignore                           # Ignora target/, uploads/, .env, arquivos de IDE
├── README.md                            # Instruções de build, execução, credenciais e endpoints
└── src/
    ├── main/
    │   ├── java/br/edu/uea/chamados/
    │   │   ├── ChamadosTiApiApplication.java
    │   │   ├── config/
    │   │   │   ├── OpenApiConfig.java             # Springdoc OpenAPI + Bearer JWT scheme
    │   │   │   ├── StorageProperties.java         # Configuração do diretório/limites de anexos
    │   │   │   └── WebConfig.java                 # Configuração de paginação/CORS
    │   │   ├── domain/
    │   │   │   ├── enums/
    │   │   │   │   ├── StatusChamado.java
    │   │   │   │   ├── Prioridade.java
    │   │   │   │   ├── Papel.java
    │   │   │   │   └── AcaoHistorico.java
    │   │   │   └── model/
    │   │   │       ├── Usuario.java               # Base JOINED (UUID, sem @Data)
    │   │   │       ├── Solicitante.java
    │   │   │       ├── Tecnico.java
    │   │   │       ├── Atendente.java
    │   │   │       ├── Administrador.java
    │   │   │       ├── Equipe.java
    │   │   │       ├── Categoria.java
    │   │   │       ├── Chamado.java               # @Version + FKs LAZY sem REMOVE
    │   │   │       ├── HistoricoChamado.java
    │   │   │       ├── Anexo.java
    │   │   │       └── Notificacao.java
    │   │   ├── repository/
    │   │   │   ├── UsuarioRepository.java
    │   │   │   ├── SolicitanteRepository.java
    │   │   │   ├── TecnicoRepository.java
    │   │   │   ├── AtendenteRepository.java
    │   │   │   ├── EquipeRepository.java
    │   │   │   ├── CategoriaRepository.java
    │   │   │   ├── ChamadoRepository.java         # JpaSpecificationExecutor + PESSIMISTIC_WRITE
    │   │   │   ├── HistoricoChamadoRepository.java
    │   │   │   ├── AnexoRepository.java
    │   │   │   ├── NotificacaoRepository.java
    │   │   │   └── spec/
    │   │   │       └── ChamadoSpecification.java  # Filtros dinâmicos + ordenação de fila
    │   │   ├── event/
    │   │   │   ├── ChamadoStatusAlteradoEvent.java    # Record de evento de domínio
    │   │   │   └── NotificacaoChamadoListener.java    # @EventListener criando Notificacao
    │   │   ├── service/
    │   │   │   ├── AuthService.java
    │   │   │   ├── ChamadoService.java            # Ciclo de vida, máquina de estados, fila, lock
    │   │   │   ├── ProtocoloGeneratorService.java # Geração única de protocolo
    │   │   │   ├── AnexoService.java              # Validação, armazenamento e download seguro
    │   │   │   ├── NotificacaoService.java        # Listagem e marcação de leitura
    │   │   │   ├── UsuarioService.java            # CRUD admin + unicidade matrícula/e-mail
    │   │   │   ├── EquipeService.java
    │   │   │   ├── CategoriaService.java          # Bloqueio de exclusão se vinculada + desativação
    │   │   │   └── RelatorioService.java          # Indicadores + exportação PDF (OpenPDF) e CSV
    │   │   ├── dto/
    │   │   │   ├── auth/                          # LoginRequest, LoginResponse, UsuarioAutenticadoResponse
    │   │   │   ├── chamado/                       # Requests/Responses de Chamado e Historico (records)
    │   │   │   ├── anexo/                         # AnexoResponse
    │   │   │   ├── notificacao/                   # NotificacaoResponse
    │   │   │   ├── admin/                         # Usuario/Equipe/Categoria Requests & Responses
    │   │   │   ├── relatorio/                     # IndicadoresRelatorioResponse
    │   │   │   └── common/                        # PageResponse<T>, ApiErrorResponse, FieldValidationError
    │   │   ├── controller/
    │   │   │   ├── AuthController.java
    │   │   │   ├── ChamadoController.java
    │   │   │   ├── AnexoController.java
    │   │   │   ├── NotificacaoController.java
    │   │   │   ├── UsuarioController.java
    │   │   │   ├── EquipeController.java
    │   │   │   ├── CategoriaController.java
    │   │   │   └── RelatorioController.java
    │   │   ├── security/
    │   │   │   ├── CurrentUserProvider.java       # Contrato de resolução do usuário autenticado (UUID e Papel)
    │   │   │   ├── SecurityConfig.java            # SecurityFilterChain, JwtEncoder/Decoder HS256, BCrypt
    │   │   │   ├── JwtProperties.java
    │   │   │   ├── JwtTokenService.java
    │   │   │   ├── CustomUserDetailsService.java
    │   │   │   ├── SecurityContextHelper.java     # Implementação JWT de CurrentUserProvider
    │   │   │   └── RestSecurityExceptionHandlers.java # 401/403 JSON padronizado
    │   │   └── exception/
    │   │       ├── ResourceNotFoundException.java          # -> 404
    │   │       ├── BusinessConflictException.java          # -> 409
    │   │       ├── BusinessValidationException.java        # -> 400
    │   │       ├── ForbiddenOperationException.java        # -> 403
    │   │       ├── UnauthorizedException.java              # -> 401
    │   │       └── GlobalExceptionHandler.java             # @RestControllerAdvice (400/401/403/404/409)
    │   └── resources/
    │       ├── application.yml                    # Configuração comum (paginação, JWT, multipart, OpenAPI)
    │       ├── application-dev.yml                # H2 + H2 console + ddl-auto create-drop + data.sql
    │       ├── application-prod.yml               # PostgreSQL + ddl-auto update/validate
    │       └── data.sql                           # Dados iniciais de teste para todos os perfis
    └── test/
        ├── java/br/edu/uea/chamados/
        │   ├── domain/                            # Testes de integridade do modelo/repositories
        │   ├── service/                           # Testes unitários e de Observer/máquina de estados
        │   ├── controller/                        # Testes integrados MockMvc (filtros, paginação, erros)
        │   └── security/                          # Testes de autenticação JWT e matriz RBAC
        └── resources/
            └── application-test.yml               # Perfil de testes isolado em H2
```

**Structure Decision**: Projeto único Maven/Spring Boot na raiz do repositório (`chamados-ti-api/`), mantendo intactos `.specify/`, `.agents/`, `specs/` e `docs/`. A organização de pacotes segue arquitetura em camadas limpa sob `br.edu.uea.chamados`, separando claramente domínio, repositórios/especificações, eventos Observer, serviços de negócio, DTOs imutáveis (`record`), controladores REST, segurança JWT e tratamento global de exceções.

---

## Plano de Execução em 6 Fases

### Fase 1 — Domínio e Repositories
- **Objetivo**: Estabelecer a fundação do projeto Spring Boot 3.5.16 + Java 21 + Maven Wrapper na raiz e modelar integralmente a camada de persistência.
- **Entregas**:
  - `pom.xml`, `mvnw`, `mvnw.cmd`, `.mvn/wrapper/maven-wrapper.properties`, `ChamadosTiApiApplication.java`, `application.yml` base.
  - Enums (`StatusChamado`, `Prioridade`, `Papel`, `AcaoHistorico`) mapeados com `@Enumerated(EnumType.STRING)`.
  - Entidades JPA (`Usuario` com `InheritanceType.JOINED`, `Solicitante`, `Tecnico`, `Atendente`, `Administrador`, `Equipe`, `Categoria`, `Chamado` com `@Version`, `HistoricoChamado`, `Anexo`, `Notificacao`) utilizando `UUID`, `@ManyToOne(fetch = FetchType.LAZY)`, sem `CascadeType.REMOVE` e sem `@Data`.
  - Repositories Spring Data JPA (incluindo `ChamadoRepository extends JpaRepository<Chamado, UUID>, JpaSpecificationExecutor<Chamado>` com consulta `@Lock(LockModeType.PESSIMISTIC_WRITE)` para assunção atômica e `existsByCategoriaId(UUID)` para proteção de categorias).
  - Testes `@DataJpaTest` validando mapeamentos, chaves estrangeiras, `UUID`, `EnumType.STRING` e consultas de repositório.

### Fase 2 — Serviços, Regras de Negócio e Observer
- **Objetivo**: Implementar todas as regras de negócio (`FR-004`–`FR-023`), a máquina de estados e o padrão Observer desacoplado.
- **Entregas**:
  - Exceções tipadas de domínio (`ResourceNotFoundException`, `BusinessConflictException`, `BusinessValidationException`, `ForbiddenOperationException`, `UnauthorizedException`).
  - `ProtocoloGeneratorService` e `ChamadoService` cobrindo: abertura pelo solicitante (`H1`) e pelo atendente (`H7`), edição (`H9`) e classificação/encaminhamento (`H8`) apenas enquanto `ABERTO`, fila ordenada (`H4`), assunção atômica impedindo dupla atribuição (`H5`), registro obrigatório de diagnóstico/solução (`H6`), confirmação (`CONCLUIDO`) e reabertura com motivo obrigatório desvinculando técnico (`H3`), além de gravação obrigatória em `HistoricoChamado`.
  - **Padrão Observer**: evento imutável `ChamadoStatusAlteradoEvent` publicado via `ApplicationEventPublisher` em toda mudança de status e consumido por `NotificacaoChamadoListener` (`@EventListener`) para persistir registros em `Notificacao` destinados aos atores correspondentes.
  - `AnexoService` (validação de tipo/tamanho ≤ 5 MB, armazenamento seguro e download), `NotificacaoService`, `UsuarioService` (unicidade de matrícula/e-mail), `EquipeService`, `CategoriaService` (bloqueio de `DELETE` se houver chamados vinculados; desativação preservando histórico) e `RelatorioService` (indicadores consolidados + exportação `PDF` via OpenPDF e `CSV` UTF-8, validando `dataInicio <= dataFim`).
  - Testes unitários e de integração de serviço validando cada transição válida/inválida, disparo do Observer e bloqueio de exclusão de categoria.

### Fase 3 — DTOs, Controllers e Filtros Dinâmicos
- **Objetivo**: Expor os contratos REST (`/api/v1/**`) usando Java `record`s, validação de entrada, filtros dinâmicos paginados no banco e tratamento global de exceções.
- **Entregas**:
  - Pacotes de DTOs `record` (`dto/auth`, `dto/chamado`, `dto/anexo`, `dto/notificacao`, `dto/admin`, `dto/relatorio`, `dto/common`) com anotações Bean Validation (`@NotBlank`, `@NotNull`, `@Email`, `@Size`).
  - `ChamadoSpecification` compondo filtros dinâmicos por `status`, `prioridade`, `setor`, `categoriaId`, `tecnicoId`, `equipeId`, `solicitanteId`, `dataInicio`, `dataFim`, `protocolo` e `termo`, mais ordenação semântica de prioridade (`ALTA` > `MEDIA` > `BAIXA`) + `dataAbertura ASC` para a fila técnica, com paginação padrão `page = 0`, `size = 20`.
  - Controllers REST (`ChamadoController`, `AnexoController`, `NotificacaoController`, `UsuarioController`, `EquipeController`, `CategoriaController`, `RelatorioController`) seguindo exatamente [rest-api-contracts.md](contracts/rest-api-contracts.md).
  - `GlobalExceptionHandler` (`@RestControllerAdvice`) mapeando `400`, `401`, `403`, `404` e `409` (incluindo `ObjectOptimisticLockingFailureException` / `PessimisticLockingFailureException` → `409 Conflict` e `MethodArgumentNotValidException` → `400 Bad Request`) para `ApiErrorResponse`.
  - Interface `CurrentUserProvider` (desacoplando controllers e serviços da camada JWT antes da Fase 4; nos testes da Fase 3 usa `@AutoConfigureMockMvc(addFilters = false)` + stub de usuário autenticado) e testes MockMvc validando contratos, filtros combinados, paginação e todos os códigos de erro.

### Fase 4 — Segurança JWT e Permissões por Papel
- **Objetivo**: Proteger toda a API com autenticação stateless JWT (Spring Security + OAuth2 Resource Server / JOSE) e RBAC rigoroso para `SOLICITANTE`, `TECNICO`, `ATENDENTE` e `ADMIN`.
- **Entregas**:
  - `JwtProperties`, `SecurityConfig` (`SecurityFilterChain` stateless, `NimbusJwtEncoder` e `NimbusJwtDecoder` HS256, `BCryptPasswordEncoder`, `JwtAuthenticationConverter` mapeando `role` → `ROLE_*`, `@EnableMethodSecurity`).
  - `CustomUserDetailsService`, `JwtTokenService`, `AuthService`, `AuthController` (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`) e `SecurityContextHelper`.
  - `RestSecurityExceptionHandlers` garantindo respostas `401` e `403` no formato padronizado `ApiErrorResponse`.
  - Regras `@PreAuthorize` por endpoint + checagens de posse/responsabilidade na camada de serviço (`SOLICITANTE` apenas nos próprios chamados/notificações; `TECNICO` apenas nos chamados que assumiu para registrar solução; `ATENDENTE` limitado a listar solicitantes em `/usuarios`).
  - Testes de segurança cobrindo login válido/inválido/usuário inativo, acesso sem token (`401`), violação de papel (`403`) e violação de propriedade (`403`).

### Fase 5 — Swagger/OpenAPI e Dados de Teste
- **Objetivo**: Disponibilizar documentação interativa completa e ambiente de desenvolvimento pronto para demonstração imediata.
- **Entregas**:
  - `OpenApiConfig` com `springdoc-openapi-starter-webmvc-ui`, metadados da API e botão *Authorize* configurado para `Bearer JWT`.
  - Anotações `@Tag`, `@Operation` e `@ApiResponses` nos controllers para refletir [openapi.yaml](contracts/openapi.yaml).
  - `application-dev.yml` (H2 em modo PostgreSQL, H2 console liberado apenas em `dev`, `ddl-auto: create-drop`, `defer-datasource-initialization: true`, `sql.init.mode: always`).
  - `src/main/resources/data.sql` populando equipes, categorias (ativas e 1 inativa vinculada), usuários de todos os 4 papéis com hashes BCrypt válidos, chamados nos 5 estados, históricos e notificações.
  - Testes integrados ponta a ponta (cenários BDD das 15 histórias de usuário) + validação de carregamento do Swagger UI (`/v3/api-docs` e `/swagger-ui.html`).

### Fase 6 — PostgreSQL e Docker Compose
- **Objetivo**: Preparar empacotamento e execução reprodutível em produção com PostgreSQL e containers Docker.
- **Entregas**:
  - `application-prod.yml` configurado para PostgreSQL via variáveis de ambiente (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JPA_DDL_AUTO` com padrão `update` e suporte a `validate`), desabilitando H2 console.
  - `Dockerfile` multi-stage (stage 1: `eclipse-temurin:21-jdk-alpine` executando `./mvnw package -DskipTests`; stage 2: `eclipse-temurin:21-jre-alpine` com usuário não-root e `EXPOSE 8080`).
  - `docker-compose.yml` com serviço `db` (`postgres:16-alpine`, `healthcheck` via `pg_isready`, volume `pgdata`) e serviço `api` (`depends_on: condition: service_healthy`, perfil `prod`, volume de anexos).
  - `.env.example`, `.gitignore` e `README.md` completo (dependências, build com Maven Wrapper, execução `dev` e Docker `prod`, credenciais de teste, resumo dos endpoints e link para a documentação do projeto).

## Complexity Tracking

> Não há violações não justificadas nos portões de arquitetura; a tabela abaixo documenta apenas escolhas de design relevantes para rastreabilidade técnica.

| Decisão | Justificativa | Alternativa Mais Simples Rejeitada |
| :--- | :--- | :--- |
| Herança JPA `JOINED` (`Usuario` → `Solicitante`, `Tecnico`, `Atendente`, `Administrador`) | Mantém as entidades do modelo de domínio como tabelas próprias fortemente tipadas e permite FK íntegra em `HistoricoChamado.autor` e `Notificacao.destinatario` | `SINGLE_TABLE` geraria colunas nulas esparsas e afastaria o schema físico do diagrama UML |
| `@Version` + `PESSIMISTIC_WRITE` na assunção de chamado | Garante `SC-003` (zero dupla atribuição sob concorrência simultânea) tanto em H2 quanto em PostgreSQL | Verificação apenas em memória (`if tecnico != null`) sofre *race condition* sob requisições concorrentes |
| `OpenPDF 3.0.5` para exportação PDF | Requisito explícito de `H12` / `FR-023` (exportação de relatório em PDF e CSV) com biblioteca leve compatível com Java 21 | Exportar apenas CSV não atenderia `H12` / `FR-023` / `SC-007` |
