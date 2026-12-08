# Quickstart & Validation Guide: API de Chamados de Suporte de TI

**Feature**: `001-chamados-suporte-ti`  
**References**: [spec.md](spec.md) | [data-model.md](data-model.md) | [rest-api-contracts.md](contracts/rest-api-contracts.md) | [openapi.yaml](contracts/openapi.yaml)

Este guia descreve como executar e validar ponta a ponta a API após a implementação (em modo desenvolvimento com H2 e em modo produção com PostgreSQL + Docker Compose).

---

## 1. Pré-requisitos

- **Java 21 LTS** (verificado no ambiente: Corretto 21)
- **Maven Wrapper** incluído na raiz do repositório (`./mvnw` no Linux/macOS ou `.\mvnw.cmd` no Windows — não exige Maven global)
- **Docker** e **Docker Compose** (para o perfil `prod` com PostgreSQL)

---

## 2. Execução em Perfil `dev` (H2 + `data.sql`)

```powershell
# Compilar e executar a suíte de testes automatizados
.\mvnw.cmd test

# Subir a aplicação no perfil dev (padrão)
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

**URLs locais (`dev`)**:
- **Swagger UI (OpenAPI)**: `http://localhost:8080/swagger-ui.html`
- **Especificação OpenAPI JSON**: `http://localhost:8080/v3/api-docs`
- **H2 Console**: `http://localhost:8080/h2-console` (`JDBC URL`: `jdbc:h2:mem:chamadosdb`, usuário `sa`, senha vazia)

### Credenciais Iniciais de Teste (`data.sql`)

| Papel | E-mail | Matrícula | Senha (`dev`) |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin@uea.edu.br` | `ADM001` | `Admin@123` |
| `ATENDENTE` | `atendente@uea.edu.br` | `ATD001` | `Atendente@123` |
| `TECNICO` (Suporte N1) | `tecnico1@uea.edu.br` | `TEC001` | `Tecnico@123` |
| `TECNICO` (Redes) | `tecnico2@uea.edu.br` | `TEC002` | `Tecnico@123` |
| `SOLICITANTE` (Financeiro) | `solicitante1@uea.edu.br` | `SOL001` | `Solicitante@123` |
| `SOLICITANTE` (RH) | `solicitante2@uea.edu.br` | `SOL002` | `Solicitante@123` |

---

## 3. Cenários de Validação Ponta a Ponta

Todos os endpoints seguem os contratos descritos em [rest-api-contracts.md](contracts/rest-api-contracts.md).

### Cenário A — Ciclo Completo do Chamado + Observer (`H1` → `H4` → `H5` → `H6` → `H3`)
1. **Login como `SOLICITANTE`** (`POST /api/v1/auth/login` com `solicitante1@uea.edu.br`) e guardar o `accessToken`.
2. **Abrir chamado (`H1`)**: `POST /api/v1/chamados` com categoria ativa, título, descrição, setor e prioridade `ALTA`.
   - **Esperado**: `201 Created`, protocolo único gerado, `status = ABERTO`, registro inicial em `GET /api/v1/chamados/{id}/historico` e notificação criada para técnicos da equipe.
3. **Enviar anexo**: `POST /api/v1/chamados/{id}/anexos` (`multipart/form-data`).
   - **Esperado**: `201 Created` com metadados; listável e baixável via `GET .../download`.
4. **Login como `TECNICO`** (`tecnico1@uea.edu.br`) e consultar a fila (`H4`): `GET /api/v1/chamados/fila`.
   - **Esperado**: chamado aparece ordenado por prioridade `ALTA` primeiro e `dataAbertura` crescente.
5. **Assumir chamado (`H5`)**: `PATCH /api/v1/chamados/{id}/assumir`.
   - **Esperado**: `200 OK`, `status = EM_ATENDIMENTO`, `tecnicoId` preenchido, histórico gravado e notificação gerada para `solicitante1`.
6. **Validar bloqueio de dupla atribuição (`H5`)**: tentar assumir o mesmo `{id}` com `tecnico2@uea.edu.br`.
   - **Esperado**: `409 Conflict` informando que o chamado já possui responsável.
7. **Registrar diagnóstico e solução (`H6`)**: `PATCH /api/v1/chamados/{id}/solucao` como `tecnico1`.
   - **Esperado**: `200 OK`, `status = AGUARDANDO_CONFIRMACAO`, notificação gerada para `solicitante1`. (Envio sem `solucao` retorna `400 Bad Request`; tentativa por `tecnico2` retorna `403 Forbidden`.)
8. **Reabrir com motivo (`H3`)**: como `solicitante1`, `PATCH /api/v1/chamados/{id}/reabrir` com `{ "motivo": "Erro persistiu após reinício" }`.
   - **Esperado**: `200 OK`, `status = REABERTO`, `tecnicoId = null`, chamado reaparece em `GET /api/v1/chamados/fila` e notificação é gerada via Observer.
9. **Novo atendimento e confirmação (`H5` → `H6` → `H3`)**: técnico assume novamente, registra solução e `solicitante1` confirma via `PATCH /api/v1/chamados/{id}/confirmar`.
   - **Esperado**: `200 OK`, `status = CONCLUIDO`, `dataEncerramento` preenchida e notificação gerada para o técnico.

### Cenário B — Operações do Atendente (`H7`, `H8`, `H9`)
1. Autenticar como `ATENDENTE` (`atendente@uea.edu.br`).
2. Abrir chamado em nome de `SOL002` (`POST /api/v1/chamados/atendente`) → `201 Created`, `status = ABERTO`.
3. Atualizar descrição (`PUT /api/v1/chamados/{id}`) e encaminhar para equipe (`PATCH /api/v1/chamados/{id}/encaminhar`) enquanto `ABERTO` → `200 OK` com histórico registrado.
4. Tentar editar/encaminhar um chamado já `EM_ATENDIMENTO` → `409 Conflict`.

### Cenário C — Filtros Dinâmicos, Paginação e Isolamento de Acesso (`H2`, `US11`, `US12`)
1. `GET /api/v1/chamados?status=ABERTO&prioridade=ALTA&setor=Financeiro&page=0&size=20` como `ADMIN`/`TECNICO` → página filtrada com metadados (`page`, `size`, `totalElements`, `totalPages`).
2. `GET /api/v1/chamados` como `solicitante1` → retorna exclusivamente chamados de `solicitante1`; acesso direto a chamado de `solicitante2` retorna `403 Forbidden`.
3. `GET /api/v1/notificacoes?apenasNaoLidas=true` e `PATCH /api/v1/notificacoes/{id}/lida` → alterna `lida = true`; tentativa sobre notificação de outro usuário retorna `403 Forbidden`.

### Cenário D — Administração e Relatórios (`H10`, `H11`, `H12`)
1. Autenticar como `ADMIN` (`admin@uea.edu.br`).
2. Tentar cadastrar usuário com matrícula já existente (`POST /api/v1/usuarios`) → `409 Conflict`.
3. Tentar excluir categoria vinculada a chamados (`DELETE /api/v1/categorias/{id}`) → `409 Conflict`; desativar via `PATCH /api/v1/categorias/{id}/desativar` → `200 OK`, histórico preservado e abertura com essa categoria bloqueada (`409 Conflict`).
4. Consultar indicadores (`GET /api/v1/relatorios/indicadores?dataInicio=...&dataFim=...`) → `200 OK`; exportar `GET /api/v1/relatorios/exportar?formato=PDF` e `formato=CSV` → arquivos válidos baixados; intervalo invertido (`dataInicio > dataFim`) → `400 Bad Request`.

---

## 4. Execução em Perfil `prod` (PostgreSQL + Docker Compose)

```powershell
# Criar arquivo de ambiente a partir do exemplo
Copy-Item .env.example .env

# Construir imagem da API e subir PostgreSQL + API
docker compose up --build -d

# Verificar saúde dos containers e logs
docker compose ps
docker compose logs -f api

# Encerrar containers (preservando volume do PostgreSQL)
docker compose down
```

**Validação em `prod`**:
- A API inicia conectada ao PostgreSQL com perfil `prod` (`SPRING_PROFILES_ACTIVE=prod`) e `JPA_DDL_AUTO=update` (ou `validate`).
- Console H2 indisponível (`404`); Swagger UI acessível em `http://localhost:8080/swagger-ui.html`.
- Reiniciar o container `api` mantém todos os chamados, históricos, notificações e anexos persistidos nos volumes Docker.
