# Data Model: Sistema de Abertura e Acompanhamento de Chamados de Suporte de TI

**Feature**: `001-chamados-suporte-ti`  
**Base Package**: `br.edu.uea.chamados.domain`  
**Date**: 2026-12-07

## Regras Globais de Modelagem JPA

1. **Identificadores**: Todas as entidades utilizam `UUID` como chave primária (`@Id @GeneratedValue(strategy = GenerationType.UUID)`).
2. **Enums**: Todos os enums são persistidos como texto (`@Enumerated(EnumType.STRING)`).
3. **Relacionamentos `@ManyToOne`**: Todos configurados explicitamente com `fetch = FetchType.LAZY` e **sem** `CascadeType.REMOVE` (e sem `CascadeType.ALL`).
4. **Lombok em Entidades JPA**: **Proibido usar `@Data`**. Utilizar `@Getter`, `@Setter`, `@NoArgsConstructor` e implementação segura de `equals`/`hashCode` baseada em `id` (compatível com proxies Hibernate, evitando carregar associações `LAZY`).
5. **Integridade Referencial**: Exclusão de `Categoria` vinculada a qualquer `Chamado` é bloqueada na camada de serviço (e protegida por FK sem `ON DELETE CASCADE`), permitindo apenas desativação lógica (`ativa = false`).

---

## Enums de Domínio

| Enum | Pacote | Valores (`EnumType.STRING`) | Uso |
| :--- | :--- | :--- | :--- |
| `StatusChamado` | `domain.enums` | `ABERTO`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO`, `CONCLUIDO` | Ciclo de vida do `Chamado` e histórico |
| `Prioridade` | `domain.enums` | `BAIXA`, `MEDIA`, `ALTA` | Classificação de urgência do `Chamado` |
| `Papel` | `domain.enums` | `SOLICITANTE`, `TECNICO`, `ATENDENTE`, `ADMIN` | Controle de acesso (RBAC / JWT) |
| `AcaoHistorico` | `domain.enums` | `ABERTURA`, `ATUALIZACAO_DADOS`, `ENCAMINHAMENTO`, `ASSUNCAO`, `REGISTRO_SOLUCAO`, `CONFIRMACAO_RESOLUCAO`, `REABERTURA`, `ANEXO_ADICIONADO` | Tipificação das entradas de `HistoricoChamado` |

---

## Entidades e Tabelas

### 1. `Usuario` (Entidade Base Abstrata — `usuarios`)
Estratégia: `@Inheritance(strategy = InheritanceType.JOINED)`

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` | PK, `@GeneratedValue(strategy = GenerationType.UUID)` |
| `nome` | `nome` | `VARCHAR(120)` | `NOT NULL` |
| `matricula` | `matricula` | `VARCHAR(40)` | `NOT NULL`, `UNIQUE` |
| `email` | `email` | `VARCHAR(150)` | `NOT NULL`, `UNIQUE` |
| `senhaHash` | `senha_hash` | `VARCHAR(255)` | `NOT NULL` (BCrypt) |
| `papel` | `papel` | `VARCHAR(30)` | `NOT NULL`, `@Enumerated(EnumType.STRING)` |
| `ativo` | `ativo` | `BOOLEAN` | `NOT NULL`, default `true` |
| `criadoEm` | `criado_em` | `TIMESTAMP` | `NOT NULL` |
| `atualizadoEm` | `atualizado_em` | `TIMESTAMP` | `NOT NULL` |

---

### 2. `Solicitante extends Usuario` (`solicitantes`)
Representa o funcionário que abre e acompanha chamados.

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` (herdado) | `id` | `UUID` | PK e FK → `usuarios(id)` |
| `setor` | `setor` | `VARCHAR(100)` | `NOT NULL` |
| `contato` | `contato` | `VARCHAR(60)` | Opcional (telefone/ramal para balcão H7) |

- **Relacionamentos**: `1 : 0..*` com `Chamado` (mapeado em `Chamado.solicitante`).

---

### 3. `Tecnico extends Usuario` (`tecnicos`)
Representa o técnico de TI que visualiza a fila, assume chamados e registra diagnóstico/solução.

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` (herdado) | `id` | `UUID` | PK e FK → `usuarios(id)` |
| `especialidade` | `especialidade` | `VARCHAR(120)` | `NOT NULL` |
| `equipe` | `equipe_id` | `UUID` (FK → `equipes.id`) | `@ManyToOne(fetch = FetchType.LAZY)`, `nullable = false` |

- **Relacionamentos**: integra `1` `Equipe`; atende `0..*` `Chamado`.

---

### 4. `Atendente extends Usuario` (`atendentes`)
Representa o atendente de TI (balcão/telefone) que cadastra chamados em nome de funcionários, classifica, encaminha e complementa dados enquanto `ABERTO`.

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` (herdado) | `id` | `UUID` | PK e FK → `usuarios(id)` |
| `ramal` | `ramal` | `VARCHAR(30)` | Opcional |

- **Relacionamentos**: registra `0..*` `Chamado` (mapeado em `Chamado.atendente`).

---

### 5. `Administrador extends Usuario` (`administradores`)
Representa o perfil `ADMIN` que gerencia usuários, equipes, categorias e relatórios.

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` (herdado) | `id` | `UUID` | PK e FK → `usuarios(id)` |

---

### 6. `Equipe` (`equipes`)
Grupo organizacional de atendimento técnico.

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` | PK |
| `nome` | `nome` | `VARCHAR(100)` | `NOT NULL`, `UNIQUE` |
| `setor` | `setor` | `VARCHAR(100)` | `NOT NULL` |
| `ativa` | `ativa` | `BOOLEAN` | `NOT NULL`, default `true` |
| `criadoEm` | `criado_em` | `TIMESTAMP` | `NOT NULL` |
| `atualizadoEm` | `atualizado_em` | `TIMESTAMP` | `NOT NULL` |

---

### 7. `Categoria` (`categorias`)
Classificação padronizada do tipo de problema de TI.

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` | PK |
| `nome` | `nome` | `VARCHAR(100)` | `NOT NULL`, `UNIQUE` |
| `ativa` | `ativa` | `BOOLEAN` | `NOT NULL`, default `true` |
| `equipeResponsavel` | `equipe_responsavel_id` | `UUID` (FK → `equipes.id`) | `@ManyToOne(fetch = FetchType.LAZY)`, opcional (se nula, H8 exige configuração/seleção) |
| `criadoEm` | `criado_em` | `TIMESTAMP` | `NOT NULL` |
| `atualizadoEm` | `atualizado_em` | `TIMESTAMP` | `NOT NULL` |

- **Regra crítica (`FR-022`)**: Se existir qualquer `Chamado` referenciando a `Categoria`, `DELETE` é recusado com `409 Conflict`; apenas desativação (`ativa = false`) é permitida. Categorias com `ativa = false` são rejeitadas na abertura ou reclassificação de chamados.

---

### 8. `Chamado` (`chamados`)
Entidade central do domínio.

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` | PK |
| `protocolo` | `protocolo` | `VARCHAR(30)` | `NOT NULL`, `UNIQUE`, imutável (ex.: `CH-20261207-0001`) |
| `titulo` | `titulo` | `VARCHAR(150)` | `NOT NULL` |
| `descricao` | `descricao` | `TEXT` | `NOT NULL` |
| `equipamento` | `equipamento` | `VARCHAR(120)` | Opcional |
| `setor` | `setor` | `VARCHAR(100)` | `NOT NULL` (local/setor do atendimento) |
| `dataAbertura` | `data_abertura` | `TIMESTAMP` | `NOT NULL`, imutável |
| `dataEncerramento` | `data_encerramento` | `TIMESTAMP` | Preenchido apenas ao mudar para `CONCLUIDO` |
| `prioridade` | `prioridade` | `VARCHAR(20)` | `NOT NULL`, `@Enumerated(EnumType.STRING)` (`BAIXA`, `MEDIA`, `ALTA`) |
| `status` | `status` | `VARCHAR(30)` | `NOT NULL`, `@Enumerated(EnumType.STRING)` |
| `diagnostico` | `diagnostico` | `TEXT` | Preenchido pelo técnico em H6 |
| `solucao` | `solucao` | `TEXT` | Obrigatório ao enviar para `AGUARDANDO_CONFIRMACAO` (H6) |
| `solicitante` | `solicitante_id` | `UUID` (FK → `solicitantes.id`) | `@ManyToOne(fetch = FetchType.LAZY, optional = false)` |
| `tecnico` | `tecnico_id` | `UUID` (FK → `tecnicos.id`) | `@ManyToOne(fetch = FetchType.LAZY)`, `nullable = true` (nulo em `ABERTO` e ao voltar para `REABERTO`) |
| `atendente` | `atendente_id` | `UUID` (FK → `atendentes.id`) | `@ManyToOne(fetch = FetchType.LAZY)`, `nullable = true` (preenchido quando aberto/triado por atendente) |
| `categoria` | `categoria_id` | `UUID` (FK → `categorias.id`) | `@ManyToOne(fetch = FetchType.LAZY, optional = false)` |
| `equipe` | `equipe_id` | `UUID` (FK → `equipes.id`) | `@ManyToOne(fetch = FetchType.LAZY)`, `nullable = true` (herda equipe da categoria ou definida no encaminhamento H8) |
| `version` | `version` | `BIGINT` | `@Version` (Optimistic Locking) |

**Índices recomendados em `chamados`**:
- `idx_chamado_protocolo` (`UNIQUE` em `protocolo`)
- `idx_chamado_status_prioridade_abertura` (`status`, `prioridade`, `data_abertura`) — acelera a fila técnica e filtros dinâmicos
- `idx_chamado_solicitante` (`solicitante_id`)
- `idx_chamado_tecnico` (`tecnico_id`)
- `idx_chamado_categoria` (`categoria_id`)
- `idx_chamado_equipe` (`equipe_id`)
- `idx_chamado_setor` (`setor`)

---

### 9. `HistoricoChamado` (`historico_chamados`)
Registro cronológico imutável de todas as movimentações do chamado (`1 : 1..*`).

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` | PK |
| `chamado` | `chamado_id` | `UUID` (FK → `chamados.id`) | `@ManyToOne(fetch = FetchType.LAZY, optional = false)` |
| `autor` | `autor_id` | `UUID` (FK → `usuarios.id`) | `@ManyToOne(fetch = FetchType.LAZY, optional = false)` |
| `dataHora` | `data_hora` | `TIMESTAMP` | `NOT NULL` |
| `acao` | `acao` | `VARCHAR(40)` | `NOT NULL`, `@Enumerated(EnumType.STRING)` |
| `statusAnterior` | `status_anterior` | `VARCHAR(30)` | `@Enumerated(EnumType.STRING)`, `nullable = true` (nulo na abertura) |
| `statusNovo` | `status_novo` | `VARCHAR(30)` | `@Enumerated(EnumType.STRING)`, `nullable = true` (igual ao atual quando sem troca de status) |
| `observacao` | `observacao` | `TEXT` | Opcional / obrigatório na solução e reabertura |

---

### 10. `Anexo` (`anexos`)
Arquivos/imagens de evidência vinculados ao chamado (`1 : 0..*`).

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` | PK |
| `chamado` | `chamado_id` | `UUID` (FK → `chamados.id`) | `@ManyToOne(fetch = FetchType.LAZY, optional = false)` |
| `enviadoPor` | `enviado_por_id` | `UUID` (FK → `usuarios.id`) | `@ManyToOne(fetch = FetchType.LAZY, optional = false)` |
| `nomeArquivo` | `nome_arquivo` | `VARCHAR(255)` | `NOT NULL` (nome original sanitizado) |
| `tipoConteudo` | `tipo_conteudo` | `VARCHAR(100)` | `NOT NULL` (`image/png`, `image/jpeg`, `application/pdf`, `text/plain`) |
| `tamanhoBytes` | `tamanho_bytes` | `BIGINT` | `NOT NULL` (`<= 5_242_880` bytes = 5 MB) |
| `caminhoArmazenamento` | `caminho_armazenamento` | `VARCHAR(500)` | `NOT NULL` (chave UUID no diretório de anexos) |
| `dataEnvio` | `data_envio` | `TIMESTAMP` | `NOT NULL` |

---

### 11. `Notificacao` (`notificacoes`)
Notificações geradas automaticamente pelo listener Observer em cada transição de status (`1 : 0..*`).

| Campo Java | Coluna SQL | Tipo | Restrições / Regras |
| :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` | PK |
| `chamado` | `chamado_id` | `UUID` (FK → `chamados.id`) | `@ManyToOne(fetch = FetchType.LAZY, optional = false)` |
| `destinatario` | `destinatario_id` | `UUID` (FK → `usuarios.id`) | `@ManyToOne(fetch = FetchType.LAZY, optional = false)` |
| `mensagem` | `mensagem` | `VARCHAR(500)` | `NOT NULL` |
| `dataEnvio` | `data_envio` | `TIMESTAMP` | `NOT NULL` |
| `lida` | `lida` | `BOOLEAN` | `NOT NULL`, default `false` |

**Índices recomendados em `notificacoes`**:
- `idx_notificacao_destinatario_lida` (`destinatario_id`, `lida`, `data_envio`)

---

## Diagrama Entidade-Relacionamento (Mermaid)

```mermaid
erDiagram
    USUARIO ||--o| SOLICITANTE : "herda (JOINED)"
    USUARIO ||--o| TECNICO : "herda (JOINED)"
    USUARIO ||--o| ATENDENTE : "herda (JOINED)"
    USUARIO ||--o| ADMINISTRADOR : "herda (JOINED)"

    EQUIPE ||--o{ TECNICO : "integra"
    EQUIPE ||--o{ CATEGORIA : "equipe padrao"
    EQUIPE ||--o{ CHAMADO : "recebe"

    SOLICITANTE ||--o{ CHAMADO : "abre"
    TECNICO ||--o{ CHAMADO : "atende"
    ATENDENTE ||--o{ CHAMADO : "registra"
    CATEGORIA ||--o{ CHAMADO : "classifica"

    CHAMADO ||--|{ HISTORICO_CHAMADO : "possui"
    CHAMADO ||--o{ ANEXO : "contem"
    CHAMADO ||--o{ NOTIFICACAO : "gera"

    USUARIO ||--o{ HISTORICO_CHAMADO : "autor"
    USUARIO ||--o{ ANEXO : "enviado_por"
    USUARIO ||--o{ NOTIFICACAO : "destinatario"
```

---

## Máquina de Estados do `Chamado` e Evento Observer

```mermaid
stateDiagram-v2
    [*] --> ABERTO : Solicitante (H1) ou Atendente (H7)
    ABERTO --> ABERTO : Classificar/Encaminhar (H8) ou Atualizar (H9)
    ABERTO --> EM_ATENDIMENTO : Tecnico assume (H5) [lock]
    EM_ATENDIMENTO --> AGUARDANDO_CONFIRMACAO : Tecnico responsavel registra solucao (H6)
    AGUARDANDO_CONFIRMACAO --> CONCLUIDO : Solicitante dono confirma (H3)
    AGUARDANDO_CONFIRMACAO --> REABERTO : Solicitante dono reabre com motivo (H3) [limpa tecnico]
    REABERTO --> EM_ATENDIMENTO : Tecnico assume novamente (H5) [lock]
    CONCLUIDO --> [*]
```

### Matriz de Transições, Histórico e Destinatários do Observer (`ChamadoStatusAlteradoEvent`)

| Transição | Papel Permitido | Pré-condições | Efeito no `Chamado` | Destinatário(s) da `Notificacao` (via `@EventListener`) |
| :--- | :--- | :--- | :--- | :--- |
| `null → ABERTO` (`ABERTURA`) | `SOLICITANTE`, `ATENDENTE` | Categoria `ativa = true` | Gera protocolo, `status = ABERTO` | Técnicos ativos da `equipe` (ou todos os técnicos/atendentes ativos se sem equipe) + `solicitante` quando aberto por `ATENDENTE` |
| `ABERTO → ABERTO` (`ENCAMINHAMENTO` — H8) | `ATENDENTE` | `status == ABERTO`, categoria ativa e equipe válida | Atualiza classificação e `equipe` de destino | Técnicos ativos da `equipe` de destino |
| `ABERTO / REABERTO → EM_ATENDIMENTO` (`ASSUNCAO`) | `TECNICO` | `tecnico == null` (com lock pessimista) | Define `tecnico = autenticado`, `status = EM_ATENDIMENTO` | `solicitante` dono do chamado |
| `EM_ATENDIMENTO → AGUARDANDO_CONFIRMACAO` (`REGISTRO_SOLUCAO`) | `TECNICO` (somente o responsável) | `solucao` não vazia | Salva `diagnostico` (opcional) e `solucao` (obrigatória), `status = AGUARDANDO_CONFIRMACAO` | `solicitante` dono do chamado |
| `AGUARDANDO_CONFIRMACAO → CONCLUIDO` (`CONFIRMACAO_RESOLUCAO`) | `SOLICITANTE` (somente o dono) | Status exato | Define `dataEncerramento = now`, `status = CONCLUIDO` | `tecnico` responsável pelo atendimento |
| `AGUARDANDO_CONFIRMACAO → REABERTO` (`REABERTURA`) | `SOLICITANTE` (somente o dono) | `motivo` obrigatório não vazio | Guarda técnico anterior no evento, define `tecnico = null`, `status = REABERTO` | Técnico anterior + técnicos ativos da `equipe` (fila) |

> **Nota**: Toda transição fora dessa tabela lança `BusinessConflictException` (`409 Conflict`). O evento `ChamadoStatusAlteradoEvent` carrega `acao` (`AcaoHistorico`) para que o listener `NotificacaoChamadoListener` atenda uniformemente todas as transições de status e o encaminhamento (`ENCAMINHAMENTO`).

---

## Plano de Dados Iniciais (`src/main/resources/data.sql` — Perfil `dev`)

- **Equipes (3)**: Suporte Nível 1 (Infraestrutura), Redes e Conectividade (Infraestrutura), Sistemas Corporativos (Aplicações).
- **Categorias (5)**: Hardware (ativa, eq. Suporte N1), Impressoras (ativa, eq. Suporte N1), Rede/Internet (ativa, eq. Redes), Sistemas Internos (ativa, eq. Sistemas), Legado Desativado (`ativa = false`, vinculada a chamado histórico para testar bloqueio de exclusão H11).
- **Usuários (todos os 4 papéis com senha BCrypt documentada no `quickstart.md` / `README.md`)**:
  - 1 `ADMIN` (`admin@uea.edu.br`, matrícula `ADM001`)
  - 1 `ATENDENTE` (`atendente@uea.edu.br`, matrícula `ATD001`)
  - 2 `TECNICO` (`tecnico1@uea.edu.br` / `TEC001` na eq. Suporte N1; `tecnico2@uea.edu.br` / `TEC002` na eq. Redes)
  - 2 `SOLICITANTE` (`solicitante1@uea.edu.br` / `SOL001`, setor Financeiro; `solicitante2@uea.edu.br` / `SOL002`, setor RH)
- **Chamados (6)**: cobrindo todos os 5 estados (`ABERTO` com prioridades `ALTA` e `BAIXA`, `EM_ATENDIMENTO`, `AGUARDANDO_CONFIRMACAO`, `REABERTO` sem técnico, `CONCLUIDO` com `data_encerramento`) + registros correspondentes em `historico_chamados` e `notificacoes`.
