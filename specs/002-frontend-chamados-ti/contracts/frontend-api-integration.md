# Contract: Frontend ↔ Backend API Integration (`/api/*`)

**Feature**: `002-frontend-chamados-ti`  
**Transport**: Angular `HttpClient` via caminhos relativos `/api/*`  
**Dev Proxy**: `/api/**` → `http://localhost:8080` (`proxy.conf.json`)  
**Prod Reverse Proxy**: Nginx `location /api/` → `http://backend:8080/api/`  
**Auth Header**: `Authorization: Bearer <accessToken>` (injetado pelo interceptor a partir da memória, exceto `POST /api/auth/login`)

---

## 1. Endpoints Consumidos por Domínio

### 1.1 Autenticação (`/api/auth`)
| Método | Rota | Request | Response (`2xx`) | Papéis | Erros Esperados |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | `LoginRequest` | `LoginResponse` | Público | `400`, `401` |
| `GET` | `/api/auth/me` | — | `UsuarioAutenticadoResponse` | Autenticado | `401` |

### 1.2 Chamados (`/api/chamados`)
| Método | Rota | Query / Body | Response (`2xx`) | Papéis | Erros Esperados |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/chamados` | `AbrirChamadoRequest` | `201` `ChamadoDetalheResponse` | `SOLICITANTE` | `400`, `401`, `403`, `404`, `409` |
| `POST` | `/api/chamados/atendente` | `AbrirChamadoAtendenteRequest` | `201` `ChamadoDetalheResponse` | `ATENDENTE` | `400`, `401`, `403`, `404`, `409` |
| `GET` | `/api/chamados` | `status, prioridade, setor, categoriaId, tecnicoId, equipeId, dataInicio, dataFim, protocolo, termo, page=0, size=20, sort` | `PageResponse<ChamadoResumoResponse>` | Todos | `400`, `401` |
| `GET` | `/api/chamados/fila` | `prioridade, categoriaId, setor, equipeId, page=0, size=20` | `PageResponse<ChamadoResumoResponse>` | `TECNICO`, `ATENDENTE`, `ADMIN` | `401`, `403` |
| `GET` | `/api/chamados/{id}` | — | `ChamadoDetalheResponse` | Todos (dono p/ `SOLICITANTE`) | `401`, `403`, `404` |
| `GET` | `/api/chamados/protocolo/{protocolo}` | — | `ChamadoDetalheResponse` | Todos (dono p/ `SOLICITANTE`) | `401`, `403`, `404` |
| `GET` | `/api/chamados/{id}/historico` | — | `HistoricoChamadoResponse[]` | Todos (dono p/ `SOLICITANTE`) | `401`, `403`, `404` |
| `PUT` | `/api/chamados/{id}` | `AtualizarChamadoRequest` | `ChamadoDetalheResponse` | `ATENDENTE` | `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/api/chamados/{id}/encaminhar` | `EncaminharChamadoRequest` | `ChamadoDetalheResponse` | `ATENDENTE` | `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/api/chamados/{id}/assumir` | — | `ChamadoDetalheResponse` | `TECNICO` | `401`, `403`, `404`, `409` |
| `PATCH` | `/api/chamados/{id}/solucao` | `RegistrarSolucaoRequest` | `ChamadoDetalheResponse` | `TECNICO` (responsável) | `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/api/chamados/{id}/confirmar` | `ConfirmarResolucaoRequest?` | `ChamadoDetalheResponse` | `SOLICITANTE` (dono) | `401`, `403`, `404`, `409` |
| `PATCH` | `/api/chamados/{id}/reabrir` | `ReabrirChamadoRequest` | `ChamadoDetalheResponse` | `SOLICITANTE` (dono) | `400`, `401`, `403`, `404`, `409` |

### 1.3 Anexos (`/api/chamados/{chamadoId}/anexos`)
| Método | Rota | Request | Response (`2xx`) | Papéis | Erros Esperados |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/chamados/{chamadoId}/anexos` | `FormData` (`file`) | `201` `AnexoResponse` | Todos (regras de posse/status) | `400`, `401`, `403`, `404`, `409` |
| `GET` | `/api/chamados/{chamadoId}/anexos` | — | `AnexoResponse[]` | Todos (dono p/ `SOLICITANTE`) | `401`, `403`, `404` |
| `GET` | `/api/chamados/{chamadoId}/anexos/{anexoId}/download` | `responseType: 'blob'` | Binário com `Content-Disposition` | Todos (dono p/ `SOLICITANTE`) | `401`, `403`, `404` |

### 1.4 Notificações (`/api/notificacoes`)
| Método | Rota | Query / Body | Response (`2xx`) | Papéis | Erros Esperados |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/notificacoes` | `apenasNaoLidas=false, page=0, size=20` | `PageResponse<NotificacaoResponse>` | Autenticado | `401` |
| `PATCH` | `/api/notificacoes/{id}/lida` | — | `NotificacaoResponse` | Autenticado (dono) | `401`, `403`, `404` |
| `PATCH` | `/api/notificacoes/marcar-todas-lidas` | — | `204 No Content` | Autenticado | `401` |

### 1.5 Administração — Usuários, Equipes, Categorias e Relatórios
| Método | Rota | Query / Body | Response (`2xx`) | Papéis | Erros Esperados |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/usuarios` | `papel?, termo?, ativo?, page=0, size=20` | `PageResponse<UsuarioResponse>` | `ADMIN`, `ATENDENTE` (só solicitantes) | `401`, `403` |
| `POST` | `/api/usuarios` | `CriarUsuarioRequest` | `201` `UsuarioResponse` | `ADMIN` | `400`, `401`, `403`, `404`, `409` |
| `GET` | `/api/usuarios/{id}` | — | `UsuarioResponse` | `ADMIN` | `401`, `403`, `404` |
| `PUT` | `/api/usuarios/{id}` | `AtualizarUsuarioRequest` | `UsuarioResponse` | `ADMIN` | `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/api/usuarios/{id}/status` | `AtualizarStatusRequest` | `UsuarioResponse` | `ADMIN` | `400`, `401`, `403`, `404` |
| `GET` | `/api/equipes` | `apenasAtivas=false` | `EquipeResponse[]` | Autenticado | `401` |
| `POST` | `/api/equipes` | `EquipeRequest` | `201` `EquipeResponse` | `ADMIN` | `400`, `401`, `403`, `409` |
| `PUT` | `/api/equipes/{id}` | `EquipeRequest` | `EquipeResponse` | `ADMIN` | `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/api/equipes/{id}/status` | `AtualizarStatusRequest` | `EquipeResponse` | `ADMIN` | `400`, `401`, `403`, `404` |
| `GET` | `/api/categorias` | `apenasAtivas=false` | `CategoriaResponse[]` | Autenticado | `401` |
| `POST` | `/api/categorias` | `CategoriaRequest` | `201` `CategoriaResponse` | `ADMIN` | `400`, `401`, `403`, `404`, `409` |
| `PUT` | `/api/categorias/{id}` | `CategoriaRequest` | `CategoriaResponse` | `ADMIN` | `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/api/categorias/{id}/desativar` | — | `CategoriaResponse` | `ADMIN` | `401`, `403`, `404` |
| `PATCH` | `/api/categorias/{id}/ativar` | — | `CategoriaResponse` | `ADMIN` | `401`, `403`, `404` |
| `DELETE` | `/api/categorias/{id}` | — | `204 No Content` | `ADMIN` | `401`, `403`, `404`, **`409`** |
| `GET` | `/api/relatorios/indicadores` | `dataInicio?, dataFim?, categoriaId?, prioridade?, setor?, equipeId?` | `IndicadoresRelatorioResponse` | `ADMIN` | `400`, `401`, `403` |
| `GET` | `/api/relatorios/exportar` | `formato=PDF\|CSV` + filtros (`responseType: 'blob'`) | Arquivo PDF ou CSV | `ADMIN` | `400`, `401`, `403` |

---

## 2. Política Padronizada de Tratamento de Erros HTTP

| Status | Origem | Ação do Interceptor / Serviço | Experiência na UI |
| :--- | :--- | :--- | :--- |
| **`400`** | Bean Validation / `BusinessValidationException` / `MaxUploadSizeExceededException` | Normalizar `ApiErrorResponse` mantendo `message` e `fieldErrors` | Aplicar `setErrors` nos controles correspondentes do `FormGroup` e exibir banner de validação com `message` |
| **`401`** | Credenciais inválidas, usuário desativado ou JWT expirado/ausente | Se não for `/api/auth/login`: limpar sessão em memória e redirecionar para `/login?expired=true` | No login: alerta na caixa de login; em rotas privadas: redirecionamento imediato com banner "Sua sessão expirou" |
| **`403`** | Papel sem permissão ou acesso a chamado/notificação de terceiro | Repassar erro normalizado sem limpar sessão | Estado/banner de "Acesso negado" e botão para retornar à rota inicial do papel |
| **`404`** | ID ou protocolo inexistente | Repassar erro normalizado | Estado "Recurso não encontrado" com ação para voltar ou limpar filtro |
| **`409`** | Dupla assunção, status alterado fora de `ABERTO`, e-mail/matrícula/nome duplicado, exclusão de categoria vinculada | Repassar erro normalizado com flag `isConflict` | Banner/modal de conflito com a `message` real da API; em fila/chamado recarrega estado atualizado; em categoria exibe ação direta **"Desativar Categoria"** |
