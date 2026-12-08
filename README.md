# Sistema de Abertura e Acompanhamento de Chamados de Suporte de TI

Aplicação full-stack organizada em **monorepositório** (`backend/` + `frontend/`), composta por API RESTful em **Java 21 + Spring Boot 3.5.16** e interface web em **Angular standalone** servida via **Nginx**, desenvolvida com apoio do **Spec Kit** para o Projeto Prático Final da disciplina **Análise e Projeto de Sistemas (UEA)**.

- **Relatório Completo de Implementação**: [docs/Relatorio_Implementacao.md](docs/Relatorio_Implementacao.md)
- **Protótipo no Figma**: [Sistema de Chamados de TI (Figma)](https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-82&t=6ZbkR697OffEZ3Tb-1)

---

## Estrutura do Monorepositório

```text
chamados-ti-api/
├── backend/              # API Spring Boot (Java 21, Maven Wrapper, Dockerfile)
├── frontend/             # Aplicação Angular standalone (proxy dev + Nginx Dockerfile)
├── docs/                 # Documentos base, diagrama de domínio e Relatório de Implementação
├── specs/                # Especificações Spec-Kit (001-chamados-suporte-ti e 002-frontend-chamados-ti)
├── docker-compose.yml    # Orquestração integrada: db + backend + frontend
└── .env.example          # Variáveis de ambiente de referência
```

---

## Pré-requisitos

### Execução Completa via Containers (Recomendado)
- **Docker** e **Docker Compose** (ex.: Docker Desktop ativo com Docker Compose v2+)

### Execução Local em Desenvolvimento (Sem Docker)
- **Java 21 LTS** (Maven Wrapper já incluído em `backend/mvnw` / `backend/mvnw.cmd`)
- **Node.js 22+** e **npm** (para rodar e compilar o projeto Angular em `frontend/`)

---

## Execução com Comando Único (Docker Compose)

Na raiz do repositório (`chamados-ti-api/`):

```powershell
# Sobe PostgreSQL 16 (db), API Spring Boot (backend) e Angular + Nginx (frontend)
docker compose up --build
```

Para executar em segundo plano (`detached`) e acompanhar saúde dos 3 containers:

```powershell
docker compose up -d --build
docker compose ps
docker compose logs -f
```

Para encerrar os containers preservando os volumes persistentes (`pgdata` e `anexos_data`):

```powershell
docker compose down
```

---

## Variáveis de Ambiente

Todas as variáveis possuem valores padrão seguros para execução imediata em [docker-compose.yml](docker-compose.yml) e podem ser personalizadas copiando [.env.example](.env.example) para `.env`:

| Variável | Padrão | Descrição |
| :--- | :--- | :--- |
| `FRONTEND_PORT` | `4200` | Porta exposta no host para o Nginx do frontend (porta interna `80`) |
| `API_PORT` | `8080` | Porta exposta no host para a API Spring Boot |
| `DB_PORT` | `5432` | Porta exposta no host para o PostgreSQL 16 |
| `DB_NAME` | `chamadosdb` | Nome do banco PostgreSQL |
| `DB_USERNAME` | `chamados` | Usuário do PostgreSQL |
| `DB_PASSWORD` | `chamados123` | Senha do PostgreSQL |
| `JPA_DDL_AUTO` | `update` | Estratégia Hibernate DDL em `prod` (`update` ou `validate`) |
| `JWT_SECRET` | `chamados-ti-uea-prod-secret-key-change-me-256-bits-2026` | Segredo HMAC HS256 (mínimo 32 bytes / 256 bits) |
| `JWT_EXPIRATION_SECONDS` | `3600` | Tempo de expiração do token JWT em segundos |
| `APP_SEED_ENABLED` | `true` | Habilita o seed idempotente inicial (`ProdSeedInitializer`) quando o PostgreSQL está vazio |

---

## URLs de Acesso e Protótipo

- **Frontend Web (Angular + Nginx)**: `http://localhost:4200`
- **Backend API Base**: `http://localhost:8080` (também acessível via proxy reverso em `http://localhost:4200/api/...`)
- **Swagger UI (OpenAPI 3)**: `http://localhost:8080/swagger-ui/index.html`
- **OpenAPI JSON**: `http://localhost:8080/v3/api-docs`
- **Protótipo no Figma**: https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-82&t=6ZbkR697OffEZ3Tb-1

---

## Credenciais de Teste por Perfil

O login aceita **e-mail** ou **matrícula**. Em Docker (`prod`), os 4 usuários abaixo são criados automaticamente no primeiro boot por `ProdSeedInitializer`:

| Papel | E-mail | Matrícula | Senha | Observação |
| :--- | :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@uea.edu.br` | `ADM001` | `Admin@123` | `prod` e `dev` |
| **ATENDENTE** | `atendente@uea.edu.br` | `ATD001` | `Atendente@123` | `prod` e `dev` |
| **TECNICO** | `tecnico1@uea.edu.br` | `TEC001` | `Tecnico@123` | `prod` e `dev` |
| **SOLICITANTE** | `solicitante1@uea.edu.br` | `SOL001` | `Solicitante@123` | `prod` e `dev` |
| **TECNICO 2** | `tecnico2@uea.edu.br` | `TEC002` | `Tecnico@123` | Somente perfil `dev` (`data.sql`) |
| **SOLICITANTE 2** | `solicitante2@uea.edu.br` | `SOL002` | `Solicitante@123` | Somente perfil `dev` (`data.sql`) |

---

## Execução Local em Desenvolvimento (Sem Docker)

### 1. Backend (`dev` com H2 + `data.sql`)

```powershell
cd backend
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

- Console H2 (disponível somente em `dev`): `http://localhost:8080/h2-console` (`JDBC URL`: `jdbc:h2:mem:chamadosdb`, usuário `sa`, senha vazia).

### 2. Frontend (`ng serve` com proxy `/api/**` → `8080`)

```powershell
cd frontend
npm install
npm test -- --watch=false
npm start
```

- Aplicação web em `http://localhost:4200` encaminhando `/api/**` para `http://localhost:8080` via [frontend/proxy.conf.json](frontend/proxy.conf.json).

---

## Documentação e Artefatos

- **Relatório de Implementação (9 tópicos do edital)**: [docs/Relatorio_Implementacao.md](docs/Relatorio_Implementacao.md)
- **Diagrama de Domínio (imagem original)**: [docs/model-diagram.png](docs/model-diagram.png)
- **Especificações e Tarefas (Spec Kit)**:
  - Backend: [specs/001-chamados-suporte-ti/](specs/001-chamados-suporte-ti/)
  - Frontend & Monorepo: [specs/002-frontend-chamados-ti/](specs/002-frontend-chamados-ti/)
