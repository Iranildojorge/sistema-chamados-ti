# Data Model & Frontend Type Contracts: Frontend Web — Chamados de Suporte de TI

**Feature**: `002-frontend-chamados-ti`  
**Date**: 2026-12-08  
**Source of Truth**: `src/main/java/br/edu/uea/chamados/dto/**` e `domain/enums/**`

## 1. Enums de Domínio

Devem corresponder exatamente às strings serializadas pelo backend:

```typescript
export type Papel = 'SOLICITANTE' | 'TECNICO' | 'ATENDENTE' | 'ADMIN';

export type Prioridade = 'BAIXA' | 'MEDIA' | 'ALTA';

export type StatusChamado =
  | 'ABERTO'
  | 'EM_ATENDIMENTO'
  | 'AGUARDANDO_CONFIRMACAO'
  | 'REABERTO'
  | 'CONCLUIDO';

export type AcaoHistorico =
  | 'ABERTURA'
  | 'ATUALIZACAO_DADOS'
  | 'ENCAMINHAMENTO'
  | 'ASSUNCAO'
  | 'REGISTRO_SOLUCAO'
  | 'CONFIRMACAO_RESOLUCAO'
  | 'REABERTURA'
  | 'ANEXO_ADICIONADO';

export type FormatoRelatorio = 'PDF' | 'CSV';
```

---

## 2. Modelos de API (Espelho exato dos DTOs Java)

### 2.1 Comuns & Erros
- **`PageResponse<T>`**: `content: T[]`, `page: number`, `size: number`, `totalElements: number`, `totalPages: number`, `first: boolean`, `last: boolean`.
- **`FieldValidationError`**: `field: string`, `message: string`.
- **`ApiErrorResponse`**: `timestamp: string`, `status: number`, `error: string`, `message: string`, `path: string`, `fieldErrors: FieldValidationError[]`.

### 2.2 Autenticação (`/api/auth`)
- **`LoginRequest`**: `login: string`, `senha: string`.
- **`LoginResponse`**: `accessToken: string`, `tokenType: string`, `expiresIn: number`, `usuarioId: string`, `nome: string`, `email: string`, `matricula: string`, `papel: Papel`.
- **`UsuarioAutenticadoResponse`**: `id: string`, `nome: string`, `matricula: string`, `email: string`, `papel: Papel`, `ativo: boolean`.
- **`SessaoUsuario` (estado em memória)**: espelha `LoginResponse`, mantido em Signal privado sem persistência em Web Storage.

### 2.3 Chamados (`/api/chamados`)
- **`ChamadoResumoResponse`**: `id`, `protocolo`, `titulo`, `setor`, `prioridade`, `status`, `dataAbertura`, `solicitanteId`, `solicitanteNome`, `tecnicoId | null`, `tecnicoNome | null`, `categoriaId`, `categoriaNome`, `equipeId | null`, `equipeNome | null`.
- **`ChamadoDetalheResponse`**: todos os campos do resumo + `descricao`, `equipamento | null`, `dataEncerramento | null`, `diagnostico | null`, `solucao | null`, `atendenteId | null`, `atendenteNome | null`.
- **`AbrirChamadoRequest`**: `titulo` (obrigatório, <= 150), `descricao` (obrigatório), `equipamento?` (<= 120), `setor` (obrigatório, <= 100), `categoriaId` (obrigatório), `prioridade` (obrigatório).
- **`AbrirChamadoAtendenteRequest`**: `solicitanteId?`, `matriculaSolicitante?` (<= 40), `titulo` (<= 150), `descricao`, `equipamento?` (<= 120), `setor` (<= 100), `categoriaId`, `prioridade`. *(Pelo menos `solicitanteId` ou `matriculaSolicitante` deve ser preenchido no formulário).*
- **`AtualizarChamadoRequest`**: `titulo?` (<= 150), `descricao?`, `equipamento?` (<= 120), `setor?` (<= 100), `categoriaId?`, `prioridade?`. *(Válido somente em `ABERTO`.)*
- **`EncaminharChamadoRequest`**: `categoriaId` (obrigatório), `prioridade` (obrigatório), `equipeId?`, `observacao?`. *(Válido somente em `ABERTO`.)*
- **`RegistrarSolucaoRequest`**: `diagnostico?`, `solucao` (obrigatório). *(Válido somente pelo técnico responsável em `EM_ATENDIMENTO`.)*
- **`ConfirmarResolucaoRequest`**: `observacao?`. *(Válido somente pelo solicitante dono em `AGUARDANDO_CONFIRMACAO`.)*
- **`ReabrirChamadoRequest`**: `motivo` (obrigatório). *(Válido somente pelo solicitante dono em `AGUARDANDO_CONFIRMACAO`.)*
- **`HistoricoChamadoResponse`**: `id`, `chamadoId`, `autorId`, `autorNome`, `dataHora`, `acao`, `statusAnterior | null`, `statusNovo`, `observacao`.

### 2.4 Anexos & Notificações
- **`AnexoResponse`**: `id`, `chamadoId`, `enviadoPorId`, `enviadoPorNome`, `nomeArquivo`, `tipoConteudo`, `tamanhoBytes`, `dataEnvio`.
- **`NotificacaoResponse`**: `id`, `chamadoId`, `protocolo`, `mensagem`, `dataEnvio`, `lida`.

### 2.5 Administração & Relatórios
- **`UsuarioResponse`**: `id`, `nome`, `matricula`, `email`, `papel`, `ativo`, `setor | null`, `contato | null`, `especialidade | null`, `equipeId | null`, `equipeNome | null`, `ramal | null`, `criadoEm`, `atualizadoEm`.
- **`CriarUsuarioRequest`**:
  - Comuns: `nome` (obrigatório, <= 120), `matricula` (obrigatório, <= 40), `email` (e-mail válido, <= 150), `senha` (obrigatório, 6..100), `papel` (obrigatório).
  - Condicionais por papel no Reactive Form:
    - `SOLICITANTE`: `setor` (obrigatório, <= 100), `contato?` (<= 60).
    - `TECNICO`: `especialidade` (obrigatório, <= 120), `equipeId` (obrigatório, equipe ativa).
    - `ATENDENTE`: `ramal?` (<= 30).
    - `ADMIN`: nenhum campo específico obrigatório.
- **`AtualizarUsuarioRequest`**: `nome?` (<= 120), `email?` (<= 150), `setor?` (<= 100), `contato?` (<= 60), `especialidade?` (<= 120), `equipeId?`, `ramal?` (<= 30). *(Papel e matrícula são apenas leitura na edição.)*
- **`AtualizarStatusRequest`**: `ativo: boolean`.
- **`EquipeRequest` / `EquipeResponse`**: `nome` (obrigatório, <= 100), `setor` (obrigatório, <= 100); resposta inclui `id`, `ativa`, `criadoEm`, `atualizadoEm`.
- **`CategoriaRequest` / `CategoriaResponse`**: `nome` (obrigatório, <= 100), `equipeResponsavelId?`; resposta inclui `id`, `ativa`, `equipeResponsavelId | null`, `equipeResponsavelNome | null`, `criadoEm`, `atualizadoEm`.
- **`IndicadoresRelatorioResponse`**: `totalChamados`, `concluidos`, `pendentes`, `totalReaberturas`, `taxaReaberturaPercentual`, `tempoMedioAtendimentoMinutos`, `porStatus: Record<string, number>`, `porPrioridade: Record<string, number>`, `porCategoria: Record<string, number>`, `porEquipe: Record<string, number>`.

---

## 3. Regras de Transição e Visibilidade na UI

```text
ABERTO ──(Atendente: Editar / Encaminhar)──▶ ABERTO
  │
  └──(Técnico: Assumir)──▶ EM_ATENDIMENTO
                             │
                             └──(Técnico responsável: Registrar Solução)──▶ AGUARDANDO_CONFIRMACAO
                                                                                │
                                        ┌──(Solicitante dono: Confirmar)────────┴──▶ CONCLUIDO
                                        │
                                        └──(Solicitante dono: Reabrir + motivo)────▶ REABERTO ──(Técnico: Assumir)──▶ EM_ATENDIMENTO
```

### Matriz de Ações na Interface por Papel × Status

| Ação na UI | Papel Permitido | Status Permitido | Tratamento de Bloqueio / Conflito |
| :--- | :--- | :--- | :--- |
| Abrir chamado próprio | `SOLICITANTE` | Novo | Categorias apenas `ativa === true` |
| Abrir chamado no balcão | `ATENDENTE` | Novo | Exige solicitante ativo + categoria ativa |
| Editar dados / Encaminhar | `ATENDENTE` | `ABERTO` | Ocultar/desabilitar se `status !== 'ABERTO'`; tratar `409` |
| Assumir chamado | `TECNICO` | `ABERTO`, `REABERTO` (sem técnico) | Desabilitar botão durante submit; tratar `409` recarregando fila |
| Registrar diagnóstico/solução | `TECNICO` (responsável) | `EM_ATENDIMENTO` | Exigir `solucao` não vazia; tratar `403`/`409` |
| Confirmar / Reabrir | `SOLICITANTE` (dono) | `AGUARDANDO_CONFIRMACAO` | Reabrir exige `motivo` obrigatório; tratar `403`/`409` |
| Upload de anexo | `SOLICITANTE` (dono), `ATENDENTE` (`ABERTO`), `TECNICO` (resp. `EM_ATENDIMENTO`), `ADMIN` | Qualquer exceto `CONCLUIDO` | Validar extensão (`png,jpg,jpeg,pdf,txt`) e tamanho (`<= 5 MB`) antes do envio |
| Excluir categoria | `ADMIN` | Sem chamados vinculados | Confirmação prévia + alerta visual + tratamento `409` com botão "Desativar" |
