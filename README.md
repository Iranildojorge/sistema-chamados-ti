# API de Abertura e Acompanhamento de Chamados de Suporte de TI

API RESTful em **Java 21** e **Spring Boot 3.5.16** para organização e rastreabilidade completa de chamados de suporte de TI, baseada no projeto da disciplina **Análise e Projeto de Sistemas (UEA)**.

## Arquitetura e Padrões de Projeto

- **Camadas separadas**: `controller`, `service`, `repository` (+ `Specification`), `domain` (`model` e `enums`), `dto` (Java `record`s), `event`, `security`, `exception` e `config` sob `br.edu.uea.chamados`.
- **Padrões aplicados**:
  1. **Repository** (`Spring Data JPA` + `JpaSpecificationExecutor` + `@Lock(PESSIMISTIC_WRITE)` na assunção de chamado);
  2. **Service** (regras transacionais das histórias `H1`–`H12`, máquina de estados e relatórios);
  3. **DTO** (Java 21 `record`s imutáveis com Bean Validation + `GlobalExceptionHandler` para `400`, `401`, `403`, `404` e `409`);
  4. **Observer** (`ApplicationEventPublisher` publicando `ChamadoStatusAlteradoEvent` + `@EventListener` em `HistoricoChamadoListener` e `NotificacaoChamadoListener`).
- **Modelagem JPA**: identificadores `UUID`, enums persistidos como `STRING`, relacionamentos `@ManyToOne(fetch = FetchType.LAZY)` sem `CascadeType.REMOVE`, `@Version` em `Chamado` e sem `@Data` em entidades JPA.
- **Segurança**: Spring Security stateless + OAuth2 Resource Server / JOSE (`HS256`), senhas em BCrypt e RBAC (`ROLE_SOLICITANTE`, `ROLE_TECNICO`, `ROLE_ATENDENTE`, `ROLE_ADMIN`).

## Pré-requisitos

- **Java 21 LTS** (Maven já incluído via **Maven Wrapper** `./mvnw` / `.\mvnw.cmd`)
- **Docker** e **Docker Compose** (para execução em produção com PostgreSQL)

## Execução Local — Perfil `dev` (H2 + `data.sql`)

```powershell
# Compilar e executar toda a suíte de testes automatizados
.\mvnw.cmd test

# Subir a API no perfil dev (H2 em memória populado via data.sql)
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

- **Swagger UI**: `http://localhost:8080/swagger-ui/index.html`
- **OpenAPI JSON**: `http://localhost:8080/v3/api-docs`
- **H2 Console** (somente `dev`): `http://localhost:8080/h2-console` (`JDBC URL`: `jdbc:h2:mem:chamadosdb`, usuário `sa`, senha vazia)

### Credenciais Iniciais de Teste (`dev` e primeiro boot `prod`)

| Papel | E-mail | Matrícula | Senha |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin@uea.edu.br` | `ADM001` | `Admin@123` |
| `ATENDENTE` | `atendente@uea.edu.br` | `ATD001` | `Atendente@123` |
| `TECNICO` | `tecnico1@uea.edu.br` | `TEC001` | `Tecnico@123` |
| `TECNICO` (`dev`) | `tecnico2@uea.edu.br` | `TEC002` | `Tecnico@123` |
| `SOLICITANTE` | `solicitante1@uea.edu.br` | `SOL001` | `Solicitante@123` |
| `SOLICITANTE` (`dev`) | `solicitante2@uea.edu.br` | `SOL002` | `Solicitante@123` |

## Execução em Container — Perfil `prod` (PostgreSQL + Docker Compose)

```powershell
# (Opcional) Personalizar variáveis de ambiente
Copy-Item .env.example .env

# Construir imagem multi-stage e subir PostgreSQL + API
docker compose up -d --build

# Verificar saúde dos containers e logs
docker compose ps
docker compose logs -f api

# Encerrar containers (mantendo os volumes persistentes pgdata e anexos_data)
docker compose down
```

> Em `prod`, o `application-prod.properties` utiliza PostgreSQL com `JPA_DDL_AUTO=update` (podendo ser alternado para `validate` via variável de ambiente) e desabilita o H2 Console.

## Principais Endpoints (`/api`)

| Grupo | Rotas | Papéis |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/login`, `GET /api/auth/me` | Público (login) / Autenticado |
| **Chamados** | `POST /api/chamados`, `POST /api/chamados/atendente`, `GET /api/chamados` (filtros dinâmicos + paginação), `GET /api/chamados/fila`, `GET /api/chamados/{id}`, `GET /api/chamados/protocolo/{protocolo}`, `GET /api/chamados/{id}/historico`, `PUT /api/chamados/{id}`, `PATCH /api/chamados/{id}/encaminhar`, `PATCH /api/chamados/{id}/assumir`, `PATCH /api/chamados/{id}/solucao`, `PATCH /api/chamados/{id}/confirmar`, `PATCH /api/chamados/{id}/reabrir` | Conforme RBAC de `H1`–`H9` |
| **Anexos** | `POST /api/chamados/{chamadoId}/anexos`, `GET /api/chamados/{chamadoId}/anexos`, `GET /api/chamados/{chamadoId}/anexos/{anexoId}/download` | Autenticado (com regra de posse/papel) |
| **Notificações** | `GET /api/notificacoes`, `PATCH /api/notificacoes/{id}/lida`, `PATCH /api/notificacoes/marcar-todas-lidas` | Autenticado (somente próprias) |
| **Usuários** | `POST/GET/PUT /api/usuarios`, `PATCH /api/usuarios/{id}/status` | `ADMIN` (`ATENDENTE` lê solicitantes) |
| **Equipes** | `POST/GET/PUT /api/equipes`, `PATCH /api/equipes/{id}/status` | `ADMIN` (leitura para autenticados) |
| **Categorias** | `POST/GET/PUT/DELETE /api/categorias`, `PATCH /api/categorias/{id}/desativar`, `PATCH /api/categorias/{id}/ativar` | `ADMIN` (leitura para autenticados) |
| **Relatórios** | `GET /api/relatorios/indicadores`, `GET /api/relatorios/exportar?formato=PDF\|CSV` | `ADMIN` |

## Documentação e Especificação do Projeto

- Documento base (Trabalho Prático 1): `docs/Projeto_Pratico_1_Iranildo_Nunes.pdf`
- Enunciado do Projeto Final: `docs/Projeto Prático Final v2.pdf`
- Diagrama do Modelo de Domínio: `docs/model-diagram.png`
- Artefatos Spec-Kit (especificação, plano, modelo de dados, contratos OpenAPI e tarefas): `specs/001-chamados-suporte-ti/`
