# REST API Contracts: API de Chamados de Suporte de TI

**Feature**: `001-chamados-suporte-ti`  
**Base Path**: `/api/v1`  
**Auth Scheme**: `Authorization: Bearer <jwt>` (HS256 via Spring Security OAuth2 Resource Server / JOSE)  
**DTO Convention**: Java 21 `record`s em `br.edu.uea.chamados.dto`

---

## 1. Tratamento Global de Erros (`ApiErrorResponse`)

Todas as exceções (incluindo `401` e `403` da camada de segurança) retornam JSON padronizado:

```json
{
  "timestamp": "2026-12-07T17:00:00",
  "status": 409,
  "error": "Conflict",
  "message": "Chamado já assumido pelo técnico Carlos Silva.",
  "path": "/api/v1/chamados/550e8400-e29b-41d4-a716-446655440000/assumir",
  "fieldErrors": []
}
```

| HTTP Status | Quando ocorre |
| :--- | :--- |
| `400 Bad Request` | Falha de Bean Validation (`@Valid`), intervalo `dataInicio > dataFim`, enum inválido, anexo vazio/formato não permitido/tamanho > 5 MB, JSON malformado |
| `401 Unauthorized` | Credenciais inválidas no login, usuário desativado, token JWT ausente, malformado, expirado ou assinatura inválida |
| `403 Forbidden` | Papel sem permissão (`@PreAuthorize`), solicitante tentando acessar/confirmar chamado de outro usuário, técnico não responsável tentando registrar solução, usuário acessando notificação de terceiro |
| `404 Not Found` | `Chamado`, `Usuario`, `Solicitante`, `Tecnico`, `Equipe`, `Categoria`, `Anexo` ou `Notificacao` inexistente |
| `409 Conflict` | Dupla atribuição / lock otimista na assunção de chamado, transição de status inválida, edição/encaminhamento fora de `ABERTO`, matrícula ou e-mail duplicado, tentativa de excluir categoria com chamados vinculados, uso de categoria desativada |

---

## 2. Contrato de Paginação (`PageResponse<T>`)

Padrão global em todas as listagens paginadas: `page = 0`, `size = 20` (máximo `100`).

```json
{
  "content": [],
  "page": 0,
  "size": 20,
  "totalElements": 42,
  "totalPages": 3,
  "first": true,
  "last": false
}
```

---

## 3. Endpoints e Matriz de Permissões (RBAC)

### 3.1 Autenticação (`/api/v1/auth`)

| Método | Rota | Papéis | História | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Público | US1 | Autentica por `login` (e-mail ou matrícula) + `senha`; retorna `LoginResponse(accessToken, tokenType, expiresIn, usuarioId, nome, email, papel)` |
| `GET` | `/api/v1/auth/me` | Autenticado | US1 | Retorna dados do usuário autenticado |

### 3.2 Chamados (`/api/v1/chamados`)

| Método | Rota | Papéis | História | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/chamados` | `SOLICITANTE` | US2 (H1) | Solicitante abre chamado próprio (`ABERTO`, protocolo único, histórico, Observer) |
| `POST` | `/api/v1/chamados/atendente` | `ATENDENTE` | US8 (H7) | Atendente abre chamado em nome de um `Solicitante` (por `solicitanteId` ou `matriculaSolicitante`) |
| `GET` | `/api/v1/chamados` | `SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN` | US3 (H2), US11 | Consulta dinâmica via `Specification` + paginação (`page=0`, `size=20`). Filtros: `status`, `prioridade`, `setor`, `categoriaId`, `tecnicoId`, `equipeId`, `dataInicio`, `dataFim`, `protocolo`, `termo`. (`SOLICITANTE` vê automaticamente apenas os próprios chamados) |
| `GET` | `/api/v1/chamados/fila` | `TECNICO`, `ATENDENTE`, `ADMIN` | US4 (H4) | Fila de chamados `ABERTO`/`REABERTO` com `tecnico == null`, ordenada por prioridade (`ALTA` > `MEDIA` > `BAIXA`) e `dataAbertura ASC`, paginada (`page=0, size=20`), com filtros opcionais `prioridade`, `categoriaId`, `setor`, `equipeId` |
| `GET` | `/api/v1/chamados/{id}` | Todos (com verificação de dono p/ `SOLICITANTE`) | US3 (H2) | Detalhe completo do chamado (inclui técnico, categoria, equipe, histórico resumido e anexos) |
| `GET` | `/api/v1/chamados/protocolo/{protocolo}` | Todos (com verificação de dono p/ `SOLICITANTE`) | US3 (H2) | Consulta direta por número de protocolo |
| `GET` | `/api/v1/chamados/{id}/historico` | Todos (com verificação de dono p/ `SOLICITANTE`) | US3 (H2) | Linha do tempo cronológica de `HistoricoChamado` |
| `PUT` | `/api/v1/chamados/{id}` | `ATENDENTE` | US10 (H9) | Atualiza/complementa dados (`titulo`, `descricao`, `equipamento`, `setor`, `categoriaId`, `prioridade`) exclusivamente enquanto `ABERTO` |
| `PATCH` | `/api/v1/chamados/{id}/encaminhar` | `ATENDENTE` | US9 (H8) | Classifica (`categoriaId`, `prioridade`) e encaminha para `equipeId` (ou equipe padrão da categoria) exclusivamente enquanto `ABERTO` |
| `PATCH` | `/api/v1/chamados/{id}/assumir` | `TECNICO` | US5 (H5) | Assume chamado `ABERTO`/`REABERTO` sem técnico (`EM_ATENDIMENTO`, com lock contra dupla atribuição) |
| `PATCH` | `/api/v1/chamados/{id}/solucao` | `TECNICO` (responsável) | US6 (H6) | Registra `diagnostico` e `solucao` (obrigatória) e altera para `AGUARDANDO_CONFIRMACAO` |
| `PATCH` | `/api/v1/chamados/{id}/confirmar` | `SOLICITANTE` (dono) | US7 (H3) | Confirma resolução (`CONCLUIDO`, registra `dataEncerramento`) |
| `PATCH` | `/api/v1/chamados/{id}/reabrir` | `SOLICITANTE` (dono) | US7 (H3) | Reabre com `motivo` obrigatório (`REABERTO`, limpa `tecnico`, retorna à fila) |

### 3.3 Anexos (`/api/v1/chamados/{chamadoId}/anexos`)

| Método | Rota | Papéis | História | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/chamados/{chamadoId}/anexos` | `SOLICITANTE` (dono), `ATENDENTE` (enquanto `ABERTO`), `TECNICO` (responsável), `ADMIN` | US2 (H1) | Upload `multipart/form-data` (`file`) com validação de extensão (`PNG`, `JPG`, `JPEG`, `PDF`, `TXT`) e tamanho (`<= 5 MB`) |
| `GET` | `/api/v1/chamados/{chamadoId}/anexos` | Todos (com verificação de dono p/ `SOLICITANTE`) | US3 (H2) | Lista metadados dos anexos do chamado |
| `GET` | `/api/v1/chamados/{chamadoId}/anexos/{anexoId}/download` | Todos (com verificação de dono p/ `SOLICITANTE`) | US3 (H2) | Download seguro do arquivo com `Content-Disposition: attachment` |

### 3.4 Notificações (`/api/v1/notificacoes`)

| Método | Rota | Papéis | História | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notificacoes` | Autenticado | US12 | Lista notificações do usuário autenticado (filtro opcional `apenasNaoLidas=true`), paginada (`page=0, size=20`) |
| `PATCH` | `/api/v1/notificacoes/{id}/lida` | Autenticado (dono) | US12 | Marca notificação própria como lida (`lida = true`) |
| `PATCH` | `/api/v1/notificacoes/marcar-todas-lidas` | Autenticado | US12 | Marca todas as notificações não lidas do usuário autenticado como lidas |

### 3.5 Administração — Usuários, Equipes e Categorias

| Método | Rota | Papéis | História | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/usuarios` | `ADMIN` | US13 (H10) | Cadastra usuário (`SOLICITANTE`, `TECNICO`, `ATENDENTE` ou `ADMIN`) com validação de matrícula/e-mail únicos |
| `GET` | `/api/v1/usuarios` | `ADMIN`, `ATENDENTE` (consulta de solicitantes para H7) | US8, US13 | Lista usuários com filtros opcionais (`papel`, `termo`, `matricula`, `ativo`) e paginação (`ATENDENTE` limitado a consultar `SOLICITANTE`) |
| `GET` | `/api/v1/usuarios/{id}` | `ADMIN` | US13 (H10) | Detalha usuário |
| `PUT` | `/api/v1/usuarios/{id}` | `ADMIN` | US13 (H10) | Atualiza dados, especialidade/equipe/setor |
| `PATCH` | `/api/v1/usuarios/{id}/status` | `ADMIN` | US13 (H10) | Ativa ou desativa usuário (`ativo = true/false`) |
| `POST` | `/api/v1/equipes` | `ADMIN` | US13 (H10) | Cria equipe (`nome`, `setor`) |
| `GET` | `/api/v1/equipes` | Autenticado | US9, US13 | Lista equipes (filtro opcional `apenasAtivas`) |
| `PUT` | `/api/v1/equipes/{id}` | `ADMIN` | US13 (H10) | Atualiza equipe |
| `PATCH` | `/api/v1/equipes/{id}/status` | `ADMIN` | US13 (H10) | Ativa/desativa equipe |
| `POST` | `/api/v1/categorias` | `ADMIN` | US14 (H11) | Cria categoria (`nome`, `equipeResponsavelId`) |
| `GET` | `/api/v1/categorias` | Autenticado | US2, US14 | Lista categorias (filtro opcional `apenasAtivas`) |
| `PUT` | `/api/v1/categorias/{id}` | `ADMIN` | US14 (H11) | Atualiza categoria |
| `PATCH` | `/api/v1/categorias/{id}/desativar` | `ADMIN` | US14 (H11) | Desativa categoria (`ativa = false`) preservando histórico |
| `PATCH` | `/api/v1/categorias/{id}/ativar` | `ADMIN` | US14 (H11) | Reativa categoria (`ativa = true`) |
| `DELETE` | `/api/v1/categorias/{id}` | `ADMIN` | US14 (H11) | Exclui categoria **somente** se não houver chamados vinculados; caso contrário retorna `409 Conflict` orientando desativação |

### 3.6 Relatórios e Indicadores (`/api/v1/relatorios`)

| Método | Rota | Papéis | História | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/relatorios/indicadores` | `ADMIN` | US15 (H12) | Retorna indicadores consolidados (`totalChamados`, `concluidos`, `pendentes`, `porStatus`, `porPrioridade`, `porCategoria`, `porEquipe`, `totalReaberturas`, `taxaReaberturaPercentual`, `tempoMedioAtendimentoMinutos`) filtrados por `dataInicio`, `dataFim`, `categoriaId`, `prioridade`, `setor`, `equipeId` |
| `GET` | `/api/v1/relatorios/exportar` | `ADMIN` | US15 (H12) | Exporta relatório filtrado no formato `formato=PDF` (`application/pdf`) ou `formato=CSV` (`text/csv; charset=UTF-8`) |

---

## 4. Principais Java `record` DTOs (`br.edu.uea.chamados.dto`)

- **Auth**: `LoginRequest(login, senha)`, `LoginResponse(accessToken, tokenType, expiresIn, usuarioId, nome, email, papel)`, `UsuarioAutenticadoResponse(...)`.
- **Chamado**: `AbrirChamadoRequest(titulo, descricao, equipamento, setor, categoriaId, prioridade)`, `AbrirChamadoAtendenteRequest(solicitanteId, matriculaSolicitante, titulo, descricao, equipamento, setor, categoriaId, prioridade)`, `AtualizarChamadoRequest(...)`, `EncaminharChamadoRequest(categoriaId, prioridade, equipeId, observacao)`, `RegistrarSolucaoRequest(diagnostico, solucao)`, `ConfirmarResolucaoRequest(observacao)`, `ReabrirChamadoRequest(motivo)`, `ChamadoResumoResponse(...)`, `ChamadoDetalheResponse(...)`, `HistoricoChamadoResponse(...)`.
- **Anexo / Notificação**: `AnexoResponse(...)`, `NotificacaoResponse(id, chamadoId, protocolo, mensagem, dataEnvio, lida)`.
- **Administração**: `CriarUsuarioRequest(...)`, `AtualizarUsuarioRequest(...)`, `UsuarioResponse(...)`, `EquipeRequest(nome, setor)`, `EquipeResponse(...)`, `CategoriaRequest(nome, equipeResponsavelId)`, `CategoriaResponse(...)`.
- **Relatórios / Comuns**: `IndicadoresRelatorioResponse(...)`, `PageResponse<T>(...)`, `ApiErrorResponse(...)`, `FieldValidationError(field, message)`.
