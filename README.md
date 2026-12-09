# Sistema de Abertura e Acompanhamento de Chamados de Suporte de TI

[![Java](https://img.shields.io/badge/Java-21%20LTS-007396?logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5.16-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Angular](https://img.shields.io/badge/Angular-22%20Standalone-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker Compose](https://img.shields.io/badge/Docker%20Compose-Ready-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)

> **Projeto Prático Final — Disciplina: Análise e Projeto de Sistemas**  
> **Instituição**: Universidade do Estado do Amazonas (UEA) — Licenciatura em Computação  
> **Professor**: Prof. Dr. João da Mata  
> **Aluno**: Iranildo Jorge Andrade Nunes (Matrícula: `1619280046`)

---

## 1. Descrição Geral do Sistema

O **Sistema de Abertura e Acompanhamento de Chamados de Suporte de TI em Escritório** é uma aplicação web full-stack organizada em **monorepositório** (`backend/` + `frontend/`), projetada para substituir solicitações informais de suporte técnico (pedidos verbais, telefone ou mensagens particulares) por um fluxo centralizado, seguro e auditável.

Classificado segundo **Bertrand Meyer** como um **Sistema B (*Business*)**, o software apoia diretamente a operação organizacional e a continuidade do trabalho no escritório ao controlar todo o ciclo de vida dos atendimentos de TI:

- **Abertura e Acompanhamento (`SOLICITANTE`)**: registro de chamados com categoria ativa, prioridade (`BAIXA`, `MEDIA`, `ALTA`), setor, equipamento e anexos (`PNG`, `JPG`, `JPEG`, `PDF`, `TXT` até 5 MB), geração automática de protocolo único (`CH-AAAAMMDD-NNNN`), acompanhamento do histórico cronológico imutável e confirmação da resolução (`CONCLUIDO`) ou reabertura com justificativa obrigatória (`REABERTO`).
- **Triagem e Balcão (`ATENDENTE`)**: abertura de chamados em nome de funcionários ativos (atendimentos presenciais ou telefônicos), atualização de dados complementares e classificação/encaminhamento para equipes técnicas exclusivamente enquanto o chamado permanece `ABERTO`.
- **Fila Técnica e Atendimento (`TECNICO`)**: fila priorizada (`ALTA > MEDIA > BAIXA` e data de abertura crescente), assunção concorrente protegida contra dupla atribuição (`@Lock(PESSIMISTIC_WRITE)` + `@Version`), painel "Meus Atendimentos" e registro de diagnóstico e solução (`AGUARDANDO_CONFIRMACAO`).
- **Administração e Gestão (`ADMIN`)**: CRUD de usuários, equipes e categorias (com bloqueio `409 Conflict` na exclusão de categorias vinculadas a chamados e fluxo de desativação lógica preservando o histórico), além de painel de indicadores operacionais com exportação em **PDF** e **CSV**.
- **Arquitetura e Engenharia**:
  - **Backend (`backend/`)**: API RESTful em **Java 21 + Spring Boot 3.5.16**, arquitetura em camadas (`Controller`, `Service`, `Repository`, `Model`), autenticação **JWT (`HS256`)** com Spring Security e RBAC, filtros dinâmicos via JPA `Specification`, notificações automáticas via padrão **Observer** (`ApplicationEventPublisher` + `@EventListener`) e documentação **Swagger/OpenAPI 3**.
  - **Frontend (`frontend/`)**: aplicação **Angular 22 standalone** com Reactive Forms, Angular Signals (mantendo o token JWT **exclusivamente em memória**, sem `localStorage`/`sessionStorage`), guards e interceptors funcionais e servidor **Nginx** com proxy reverso `/api/`.

### Estrutura do Monorepositório

```text
chamados-ti-api/
├── backend/                  # API Spring Boot (Java 21, Maven Wrapper, Dockerfile, data.sql)
├── frontend/                 # Interface web Angular 22 standalone (proxy dev + Nginx Dockerfile)
├── docs/                     # Edital, Trabalho Prático 1, diagrama UML e Relatório de Implementação
├── specs/                    # Especificações e tarefas do Spec Kit (backend 001 e frontend 002)
├── .specify/                 # Constituição, templates e metadados do Spec Kit
├── docker-compose.yml        # Orquestração integrada: PostgreSQL 16 + Backend + Frontend (Nginx)
├── .env.example              # Modelo das variáveis de ambiente
└── README.md                 # Documentação principal do repositório
```

---

## 2. Pré-requisitos

### Execução Completa via Docker Compose (Recomendado)
- **Git** (para clonar o repositório)
- **Docker Desktop** ativo (com **Docker Engine** e **Docker Compose v2+**)

### Execução Local em Desenvolvimento (Sem Docker)
- **Git**
- **Java 21 LTS** (o Maven Wrapper já está incluído em `backend/mvnw` e `backend/mvnw.cmd`)
- **Node.js 22+** e **npm** (para instalar dependências, testar e servir o projeto Angular em `frontend/`)

---

## 3. Passo a Passo de Execução Única via Docker Compose

### 3.1 Clonar o repositório

```bash
git clone https://github.com/Iranildojorge/sistema-chamados-ti.git
cd sistema-chamados-ti
```

### 3.2 Configurar Variáveis de Ambiente (Opcional)

Todas as variáveis já possuem valores padrão seguros definidos no [`docker-compose.yml`](./docker-compose.yml) para execução imediata. Caso queira personalizá-las, copie o arquivo [`.env.example`](./.env.example) para `.env` na raiz do repositório:

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
```

```bash
# Linux / macOS
cp .env.example .env
```

#### Variáveis de Ambiente Suportadas

| Variável | Valor Padrão | Obrigatória | Descrição |
| :--- | :--- | :---: | :--- |
| `FRONTEND_PORT` | `4200` | Não | Porta exposta no host para o container Nginx do frontend (porta interna `80`). |
| `API_PORT` | `8080` | Não | Porta exposta no host para a API Spring Boot. |
| `DB_PORT` | `5432` | Não | Porta exposta no host para o banco PostgreSQL 16. |
| `DB_NAME` | `chamadosdb` | Não | Nome do banco de dados PostgreSQL. |
| `DB_USERNAME` | `chamados` | Não | Usuário de acesso ao PostgreSQL. |
| `DB_PASSWORD` | `chamados123` | Não | Senha de acesso ao PostgreSQL. |
| `JPA_DDL_AUTO` | `update` | Não | Estratégia DDL do Hibernate em `prod` (`update` no primeiro boot ou `validate`). |
| `JWT_SECRET` | `chamados-ti-uea-prod-secret-key-change-me-256-bits-2026` | Sim (com fallback no Compose) | Chave secreta HMAC `HS256` (mínimo de 32 bytes / 256 bits). |
| `JWT_EXPIRATION_SECONDS` | `3600` | Não | Tempo de validade do token JWT em segundos (padrão: 1 hora). |
| `APP_SEED_ENABLED` | `true` | Não | Habilita o seed inicial idempotente (`ProdSeedInitializer`) quando o PostgreSQL está vazio. |

> **Observação**: no container `backend`, as variáveis internas `SPRING_PROFILES_ACTIVE=prod`, `SERVER_PORT=8080`, `DB_URL=jdbc:postgresql://db:5432/${DB_NAME:-chamadosdb}` e `ANEXOS_DIR=/app/uploads` são configuradas automaticamente pelo `docker-compose.yml`.

### 3.3 Subir Toda a Stack com Comando Único

Na raiz do monorepositório (`chamados-ti-api/`), execute:

```bash
docker compose up --build
```

Para executar em segundo plano (*detached*) e acompanhar a inicialização e o *healthcheck* dos 3 containers (`chamados-ti-postgres`, `chamados-ti-backend` e `chamados-ti-frontend`):

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f
```

Para encerrar os containers preservando os dados persistentes nos volumes `pgdata` (banco PostgreSQL) e `anexos_data` (arquivos enviados):

```bash
docker compose down
```

> Para reiniciar completamente do zero removendo também os volumes persistentes: `docker compose down -v`.

---

## 4. Endereços de Acesso, Protótipo e Relatório

Após os containers atingirem o estado `healthy`, utilize os endereços abaixo:

- **Frontend Angular (Nginx)**: [http://localhost:4200](http://localhost:4200)
- **Backend API / Swagger UI (OpenAPI 3)**: [http://localhost:8080/swagger-ui/index.html](http://localhost:8080/swagger-ui/index.html)
- **Especificação OpenAPI JSON**: [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)
- **Backend API Base**: `http://localhost:8080` *(também acessível via proxy reverso do Nginx em `http://localhost:4200/api/...`)*
- **Repositório Público no GitHub**: [https://github.com/Iranildojorge/sistema-chamados-ti](https://github.com/Iranildojorge/sistema-chamados-ti)
- **Protótipo no Figma**: [Sistema de Chamados de TI — Protótipo no Figma](https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-82&t=eHAmw4lmDh3ndAJp-1)
- **Relatório de Implementação (Item 5.2 do Edital)**:
  - **Versão para entrega (PDF)**: [./docs/Relatorio_Implementacao.pdf](./docs/Relatorio_Implementacao.pdf)
  - **Versão fonte em Markdown (9 tópicos completos)**: [./docs/Relatorio_Implementacao.md](./docs/Relatorio_Implementacao.md)

---

## 5. Credenciais de Teste por Perfil

A autenticação (`POST /api/auth/login` ou tela `/login`) aceita **e-mail** ou **matrícula** juntamente com a senha (armazenada com hash **BCrypt**).

Os usuários abaixo estão cadastrados no script SQL [`backend/src/main/resources/data.sql`](./backend/src/main/resources/data.sql) (perfil `dev` com H2) e os 4 perfis principais são também inicializados automaticamente no primeiro boot do PostgreSQL em Docker (`prod`) via [`ProdSeedInitializer.java`](./backend/src/main/java/br/edu/uea/chamados/config/ProdSeedInitializer.java):

| Perfil (Papel) | Nome | E-mail | Matrícula | Senha | Disponibilidade |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Solicitante** (`SOLICITANTE`) | Maria Financeiro | `solicitante1@uea.edu.br` | `SOL001` | `Solicitante@123` | Docker (`prod`) e Local (`dev` / `data.sql`) |
| **Solicitante 2** (`SOLICITANTE`) | Pedro RH | `solicitante2@uea.edu.br` | `SOL002` | `Solicitante@123` | Local (`dev` / `data.sql`) |
| **Técnico** (`TECNICO`) | Carlos Técnico | `tecnico1@uea.edu.br` | `TEC001` | `Tecnico@123` | Docker (`prod`) e Local (`dev` / `data.sql`) |
| **Técnico 2** (`TECNICO`) | Joana Redes | `tecnico2@uea.edu.br` | `TEC002` | `Tecnico@123` | Local (`dev` / `data.sql`) |
| **Atendente** (`ATENDENTE`) | Ana Atendente | `atendente@uea.edu.br` | `ATD001` | `Atendente@123` | Docker (`prod`) e Local (`dev` / `data.sql`) |
| **Administrador** (`ADMIN`) | Administrador TI | `admin@uea.edu.br` | `ADM001` | `Admin@123` | Docker (`prod`) e Local (`dev` / `data.sql`) |

---

## 6. Execução Local em Desenvolvimento (Sem Docker)

Caso deseje executar backend e frontend diretamente na máquina local (sem containers):

### 6.1 Backend Spring Boot (`dev` com H2 em memória + `data.sql`)

```powershell
# Windows (PowerShell)
cd backend
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

```bash
# Linux / macOS
cd backend
./mvnw test
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

- **Swagger UI**: `http://localhost:8080/swagger-ui/index.html`
- **Console H2 (apenas perfil `dev`)**: `http://localhost:8080/h2-console` (`JDBC URL`: `jdbc:h2:mem:chamadosdb`, usuário `sa`, senha vazia)

### 6.2 Frontend Angular (`ng serve` com proxy `/api/**` → `http://localhost:8080`)

Em um segundo terminal:

```bash
cd frontend
npm install
npm test -- --watch=false
npm start
```

- **Aplicação Web**: `http://localhost:4200` (encaminhando `/api/**` para o backend via [`frontend/proxy.conf.json`](./frontend/proxy.conf.json)).

---

## 7. Principais Endpoints da API REST

Todos os endpoints (exceto `POST /api/auth/login` e rotas do Swagger/OpenAPI) exigem cabeçalho `Authorization: Bearer <token>`.

| Recurso | Método e Rota | Papéis Autorizados | Descrição |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/login` | Público | Autentica por e-mail ou matrícula e emite JWT (`HS256`). |
| **Auth** | `GET /api/auth/me` | Autenticado | Retorna dados do usuário logado. |
| **Chamados** | `POST /api/chamados` | `SOLICITANTE` | Abre novo chamado com protocolo `CH-AAAAMMDD-NNNN`. |
| **Chamados** | `POST /api/chamados/atendente` | `ATENDENTE` | Abre chamado no balcão em nome de um solicitante ativo. |
| **Chamados** | `GET /api/chamados` | Todos autenticados | Consulta paginada com filtros dinâmicos (`Specification`). |
| **Chamados** | `GET /api/chamados/fila` | `TECNICO`, `ATENDENTE`, `ADMIN` | Fila de pendentes (`ABERTO`/`REABERTO` sem técnico), ordenada por prioridade e data. |
| **Chamados** | `GET /api/chamados/{id}` / `/protocolo/{protocolo}` / `/{id}/historico` | Todos autenticados (isolado por dono p/ Solicitante) | Consulta detalhada e linha do tempo cronológica imutável. |
| **Chamados** | `PUT /api/chamados/{id}` / `PATCH /api/chamados/{id}/encaminhar` | `ATENDENTE` | Atualiza dados ou classifica/encaminha (exclusivo em `ABERTO`). |
| **Chamados** | `PATCH /api/chamados/{id}/assumir` / `/{id}/solucao` | `TECNICO` | Assunção com lock pessimista (`409` em conflito) e registro de diagnóstico/solução. |
| **Chamados** | `PATCH /api/chamados/{id}/confirmar` / `/{id}/reabrir` | `SOLICITANTE` (dono) | Confirma resolução (`CONCLUIDO`) ou reabre com motivo obrigatório (`REABERTO`). |
| **Anexos** | `POST` / `GET` `/api/chamados/{chamadoId}/anexos` e `GET .../download` | Todos autenticados (com validação de posse) | Upload (`PNG/JPG/JPEG/PDF/TXT` até 5 MB), listagem e download seguro. |
| **Notificações** | `GET /api/notificacoes`, `PATCH /{id}/lida`, `PATCH /marcar-todas-lidas` | Autenticado (próprias) | Notificações geradas via padrão Observer (`@EventListener`). |
| **Admin** | `/api/usuarios`, `/api/equipes`, `/api/categorias` | `ADMIN` *(leitura filtrada p/ perfis autorizados)* | CRUDs administrativos, ativação/desativação e proteção `409` de categorias vinculadas. |
| **Relatórios** | `GET /api/relatorios/indicadores`, `GET /api/relatorios/exportar?formato=PDF\|CSV` | `ADMIN` | Indicadores consolidados (KPIs) e exportação em **PDF** e **CSV**. |

---

## 8. Documentação e Artefatos do Projeto

- **Relatório de Implementação (PDF)**: [`docs/Relatorio_Implementacao.pdf`](./docs/Relatorio_Implementacao.pdf)
- **Relatório de Implementação (Markdown completo — 9 tópicos)**: [`docs/Relatorio_Implementacao.md`](./docs/Relatorio_Implementacao.md)
- **Diagrama de Domínio Original**: [`docs/model-diagram.png`](./docs/model-diagram.png)
- **Protótipo no Figma**: [Sistema de Chamados de TI (Figma)](https://www.figma.com/design/rME8wkiDORsIZiAWOsudFf/Sistema-de-Chamados-de-TI?node-id=3-82&t=eHAmw4lmDh3ndAJp-1)
- **Especificações e Tarefas (Spec Kit)**:
  - Backend (API RESTful): [`specs/001-chamados-suporte-ti/`](./specs/001-chamados-suporte-ti/)
  - Frontend Angular & Monorepositório: [`specs/002-frontend-chamados-ti/`](./specs/002-frontend-chamados-ti/)
