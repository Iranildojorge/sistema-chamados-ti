# Contract: Angular Router, Guards & Layout Shell por Perfil

**Feature**: `002-frontend-chamados-ti`  
**Figma Reference**: `TELA 1` (`3:9`), `TELA 2` (`3:58`), `TELA 3` (`3:190`), `TELA 4` (`3:244`), `TELA 5` (`3:335`)

## 1. Mapa de Rotas Angular (Standalone + Lazy Loading)

| Path | Componente / Feature | Guardas | Perfis Permitidos | Referência Figma |
| :--- | :--- | :--- | :--- | :--- |
| `/login` | `LoginPageComponent` | `guestGuard` | Público (se já autenticado, redireciona à home do papel) | `TELA 1: LOGIN` |
| `/acesso-negado` | `ForbiddenPageComponent` | `authGuard` | Todos autenticados | Estado `403` |
| `/` (dentro do `ShellLayoutComponent`) | Redirecionamento por papel | `authGuard` | Redireciona para home do papel | — |
| `/solicitante/chamados` | `MeusChamadosPageComponent` | `authGuard`, `roleGuard(['SOLICITANTE'])` | `SOLICITANTE` | `TELA 2` |
| `/solicitante/novo-chamado` | `AbrirChamadoPageComponent` | `authGuard`, `roleGuard(['SOLICITANTE'])` | `SOLICITANTE` | `TELA 3` (card esquerdo) |
| `/notificacoes` | `NotificacoesPageComponent` | `authGuard` | Todos os papéis autenticados | Sidebar `Notificações (N)` |
| `/chamados/:id` | `ChamadoDetalhePageComponent` | `authGuard` | Todos (ações contextuais por papel × status) | `TELA 3` (card direito + histórico/anexos) |
| `/operacao/fila` | `FilaAtendimentoPageComponent` | `authGuard`, `roleGuard(['TECNICO', 'ATENDENTE', 'ADMIN'])` | `TECNICO`, `ATENDENTE`, `ADMIN` | `TELA 4` |
| `/operacao/meus-atendimentos` | `MeusAtendimentosPageComponent` | `authGuard`, `roleGuard(['TECNICO'])` | `TECNICO` | `TELA 4` (sidebar) |
| `/operacao/balcao` | `AbrirBalcaoPageComponent` | `authGuard`, `roleGuard(['ATENDENTE'])` | `ATENDENTE` | `TELA 4` (botão/menu balcão) |
| `/admin/relatorios` | `RelatoriosAdminPageComponent` | `authGuard`, `roleGuard(['ADMIN'])` | `ADMIN` | `TELA 5` (KPIs e exportação) |
| `/admin/categorias` | `CategoriasAdminPageComponent` | `authGuard`, `roleGuard(['ADMIN'])` | `ADMIN` | `TELA 5` (Categorias + proteção 409) |
| `/admin/equipes` | `EquipesAdminPageComponent` | `authGuard`, `roleGuard(['ADMIN'])` | `ADMIN` | `TELA 5` (sidebar) |
| `/admin/usuarios` | `UsuariosAdminPageComponent` | `authGuard`, `roleGuard(['ADMIN'])` | `ADMIN` | `TELA 5` (sidebar) |
| `**` | `NotFoundPageComponent` | — | Rota fallback `404` | Estado `404` |

## 2. Navegação Lateral e Cabeçalho por Papel (`ShellLayoutComponent`)

- **Topbar**:
  - Título contextual: `HelpDesk TI` (`SOLICITANTE`), `HelpDesk TI — Operação Técnica` (`TECNICO`/`ATENDENTE`), `HelpDesk TI — Administração` (`ADMIN`).
  - À direita: badge `Perfil: <Nome do Papel> (<Nome do Usuário>)` + botão `Sair` (limpa memória e navega para `/login`).
- **Sidebar dinâmica por papel**:
  - `SOLICITANTE`: `Meus Chamados` (`/solicitante/chamados`), `+ Novo Chamado` (`/solicitante/novo-chamado`), `Notificações (N)` (`/notificacoes` com badge de não lidas).
  - `TECNICO`: `Fila de Chamados` (`/operacao/fila`), `Meus Atendimentos` (`/operacao/meus-atendimentos`), `Notificações (N)` (`/notificacoes`).
  - `ATENDENTE`: `Fila de Chamados` (`/operacao/fila`), `Abrir no Balcão` (`/operacao/balcao`), `Notificações (N)` (`/notificacoes`).
  - `ADMIN`: `Relatórios e Indicadores` (`/admin/relatorios`), `Gerenciar Categorias` (`/admin/categorias`), `Gerenciar Equipes` (`/admin/equipes`), `Gerenciar Usuários` (`/admin/usuarios`), `Fila Geral` (`/operacao/fila`), `Notificações (N)` (`/notificacoes`).
