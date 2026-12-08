# Research & Architectural Decisions: Sistema de Abertura e Acompanhamento de Chamados de Suporte de TI

**Feature**: `001-chamados-suporte-ti`  
**Date**: 2026-12-07  
**Environment Verified**: OpenJDK `21.0.13` (Amazon Corretto LTS), Docker `29.9.2`, Docker Compose `v5.6.1`, `mvn` ausente globalmente (Maven Wrapper obrigatório).

## 1. Versão do Spring Boot e Compatibilidade de Ecossistema

- **Decision**: Adotar **Spring Boot `3.5.16`** com **Java 21** e **`org.springdoc:springdoc-openapi-starter-webmvc-ui:2.10.1`**, empacotado com **Maven Wrapper (`mvnw` / `mvnw.cmd`, Maven 3.9.x)**.
- **Rationale**:
  - O ambiente local possui OpenJDK 21 LTS instalado e não possui `mvn` no `PATH`; o Maven Wrapper garante builds reprodutíveis em Windows, Linux e no container Docker sem dependências pré-instaladas.
  - A linha Spring Boot `3.5.x` (`3.5.16`, última versão estável da geração 3.5) possui total maturidade com Java 21 (records, pattern matching), Hibernate 6, Spring Security 6, Spring Security OAuth2 Resource Server / Nimbus JOSE, Lombok e `springdoc-openapi-starter-webmvc-ui:2.10.1`.
  - Evita incompatibilidades de migração de pacotes/ecossistema da linha Spring Boot 4.x com bibliotecas auxiliares (`springdoc` 3.x e plugins).
- **Alternatives considered**:
  - *Spring Boot 4.x*: descartado nesta entrega por introduzir mudanças estruturais recentes em dependências de terceiros e aumentar risco de incompatibilidade com `springdoc-openapi` e Lombok.
  - *Spring Boot 3.4.x*: funcional, porém `3.5.16` traz correções acumuladas mantendo 100% de compatibilidade com Java 21 e Spring Security 6.

## 2. Estratégia de Modelagem JPA para Perfis de Usuário e Entidades de Domínio

- **Decision**: Utilizar herança JPA `@Inheritance(strategy = InheritanceType.JOINED)` com uma entidade base abstrata `Usuario` (`usuarios`) e subclasses concretas `Solicitante` (`solicitantes`), `Tecnico` (`tecnicos`), `Atendente` (`atendentes`) e `Administrador` (`administradores`). Todas as entidades usam `UUID` (`@GeneratedValue(strategy = GenerationType.UUID)`), enums com `@Enumerated(EnumType.STRING)`, relacionamentos `@ManyToOne(fetch = FetchType.LAZY)` sem `CascadeType.REMOVE`, e **sem `@Data`** (usando `@Getter`, `@Setter`, `@NoArgsConstructor` e `equals`/`hashCode` seguros por `id`).
- **Rationale**:
  - Preserva fielmente todas as entidades do modelo de domínio (`Solicitante`, `Tecnico`, `Atendente`, `Chamado`, `Categoria`, `Equipe`, `HistoricoChamado`, `Anexo`, `Notificacao`) como entidades JPA de primeira classe com chaves estrangeiras fortemente tipadas em `Chamado`.
  - Permite autenticação unificada (`UsuarioRepository`) e referências polimórficas íntegras com chave estrangeira real em `HistoricoChamado.autor` e `Notificacao.destinatario`, compatível tanto com H2 quanto com PostgreSQL.
  - Evita os riscos clássicos de `@Data` em entidades JPA (recursão infinita em `toString()`, quebra de contratos de `Set`/`HashMap` após persistência e carregamento acidental de associações `LAZY`).
- **Alternatives considered**:
  - *Tabela única (`SINGLE_TABLE`)*: deixaria colunas esparsas (`setor`, `especialidade`, `equipe_id`) nulas para outros papéis e se distanciaria do diagrama de domínio com classes separadas.
  - *Composição (`Usuario` separado de `Solicitante`/`Tecnico`/`Atendente` sem herança)*: duplicaria `nome`, `matricula` e `email` ou exigiria consultas extras e manteria FKs paralelas mais complexas para `data.sql`.

## 3. Proteção contra Dupla Atribuição de Chamados (Concorrência)

- **Decision**: Combinar **Optimistic Locking (`@Version` em `Chamado`)** com **Pessimistic Write Lock (`@Lock(LockModeType.PESSIMISTIC_WRITE)`)** na consulta de assunção de chamado (`ChamadoRepository.findByIdForUpdate`), traduzindo conflitos de concorrência ou chamado já atribuído para `409 Conflict`.
- **Rationale**:
  - Atende estritamente à regra `FR-011` e ao critério `SC-003` ("zero ocorrências de dupla atribuição mesmo sob tentativas concorrentes simultâneas").
  - O lock pessimista na transação de assunção serializa tentativas simultâneas no mesmo registro tanto em H2 quanto em PostgreSQL, enquanto `@Version` protege outras atualizações concorrentes do chamado (como edição pelo atendente versus assunção pelo técnico).
- **Alternatives considered**:
  - *Verificação apenas em memória (`if (chamado.getTecnico() != null)`)*: vulnerável a *race condition* (TOCTOU) sob requisições paralelas.
  - *Update condicional via JPQL apenas*: não dispara callbacks JPA nem facilita o carregamento consistente da entidade para histórico e evento Observer.

## 4. Padrão Observer para Notificações em Mudanças de Status

- **Decision**: Utilizar `ApplicationEventPublisher` no `ChamadoService` para publicar um `record` de evento de domínio (`ChamadoStatusAlteradoEvent`) em toda transição de status, consumido por `NotificacaoChamadoListener` anotado com `@EventListener`.
- **Rationale**:
  - Atende exatamente à diretriz do projeto (desacoplamento entre a lógica de transição do chamado e o subsistema de notificações).
  - Por executar de forma síncrona dentro da transação ativa do serviço (`@EventListener`), a criação do registro em `Notificacao` é atômica com a atualização do `Chamado` e a gravação de `HistoricoChamado`: se a transação falhar, nada fica inconsistente; se concluir, a notificação já está disponível imediatamente para consulta e verificação em testes integrados.
- **Alternatives considered**:
  - *`@Async @TransactionalEventListener(AFTER_COMMIT)`*: introduz consistência eventual e complexidade de testes/tratamento de falhas pós-commit sem necessidade no escopo da v1.
  - *Chamada direta a `NotificacaoRepository` dentro de `ChamadoService`*: viola o desacoplamento exigido pelo padrão Observer.

## 5. Autenticação JWT com Spring Security e OAuth2 Resource Server / JOSE

- **Decision**: Configurar `spring-boot-starter-security` + `spring-boot-starter-oauth2-resource-server` com assinatura simétrica **HMAC-SHA256 (`HS256`)** via `NimbusJwtEncoder` e `NimbusJwtDecoder` (a partir de `SecretKey` derivada de `app.security.jwt.secret`, mínimo 256 bits), codificação de senhas com `BCryptPasswordEncoder` e `JwtAuthenticationConverter` mapeando a claim `role` para `ROLE_<PAPEL>` com `@EnableMethodSecurity`.
- **Rationale**:
  - Usa 100% da stack oficial Spring Security / OAuth2 Resource Server / JOSE sem bibliotecas externas legadas (`jjwt`).
  - Simétrico `HS256` simplifica a configuração por variável de ambiente (`JWT_SECRET`) tanto em `dev` quanto em containers Docker (`prod`), sem necessidade de gerenciar keystores PEM locais.
  - `AuthenticationEntryPoint` e `AccessDeniedHandler` customizados garantem respostas padronizadas em JSON para `401 Unauthorized` e `403 Forbidden`.
- **Alternatives considered**:
  - *RSA (`RS256`) com par de chaves PEM*: adiciona gerenciamento de chaves privadas/públicas em volume/secrets sem benefício imediato para uma API monolítica autocontida.
  - *Biblioteca externa `jjwt`*: desnecessária e fora da diretriz explícita de usar OAuth2 Resource Server/JOSE do Spring.

## 6. Filtros Dinâmicos, Paginação e Ordenação da Fila

- **Decision**: Implementar `ChamadoRepository extends JpaRepository<Chamado, UUID>, JpaSpecificationExecutor<Chamado>` com `ChamadoSpecification` compondo predicados opcionais (`status`, `prioridade`, `setor`, `categoriaId`, `tecnicoId`, `equipeId`, `solicitanteId`, `dataInicio`, `dataFim`, `protocolo`, `termo`), utilizando `Pageable` com padrão `page = 0`, `size = 20` (máximo 100). Para a fila do técnico (US4/H4), aplicar ordenação no banco por peso da prioridade (`ALTA` = 1, `MEDIA` = 2, `BAIXA` = 3) e `dataAbertura ASC`.
- **Rationale**:
  - Delega filtragem, ordenação e paginação integralmente ao banco de dados (H2 e PostgreSQL), atendendo `SC-006` mesmo com 10.000+ chamados.
  - Como `Prioridade` é armazenada como `STRING` (`ALTA`, `BAIXA`, `MEDIA`), ordenação alfabética simples colocaria `BAIXA` antes de `MEDIA` (incorreto); uma expressão `CASE WHEN` na `Specification`/query garante ordem semântica `ALTA → MEDIA → BAIXA` + `dataAbertura ASC`.
- **Alternatives considered**:
  - *Filtragem/ordenação em memória*: inviável em escala e contrário à diretriz de paginação no banco.
  - *Enum ordinal*: proibido explicitamente pela regra "Enum como STRING".

## 7. Armazenamento de Anexos e Exportação de Relatórios (PDF e CSV)

- **Decision**:
  - **Anexos**: Persistir metadados na entidade `Anexo` (`id`, `nomeArquivo`, `tipoConteudo`, `tamanhoBytes`, `dataEnvio`, `caminhoArmazenamento`, `chamado`) e armazenar o binário em diretório configurável no sistema de arquivos (`app.storage.anexos-dir`, volume montável no Docker) com nome sanitizado baseado em `UUID`, validando extensão/content-type (`PNG`, `JPG`, `JPEG`, `PDF`, `TXT`) e limite de 5 MB por arquivo.
  - **Relatórios (`PDF` e `CSV`)**: Usar **`com.github.librepdf:openpdf:3.0.5`** para exportação em `PDF` e gerador nativo UTF-8 (com escape RFC 4180 e BOM opcional para Excel) para `CSV`, reutilizando o mesmo serviço de cálculo de indicadores (`RelatorioService`).
- **Rationale**:
  - Evita inflar tabelas relacionais com BLOBs (compatível entre H2 e PostgreSQL, sem diferenças de `OID`/`BYTEA`) e facilita download seguro com verificação de permissão por papel/dono do chamado.
  - `OpenPDF 3.0.5` é leve, compatível com Java 21, sem dependências pesadas de templates externos.
- **Alternatives considered**:
  - *Armazenar `byte[]` (`@Lob`) no banco*: cria divergências conhecidas entre H2 e PostgreSQL (`oid` vs `bytea`) e degrada backups/consultas.
  - *JasperReports para PDF*: excessivamente pesado e complexo para relatórios tabulares gerenciais.

## 8. Perfis `dev` (H2) e `prod` (PostgreSQL + Docker Compose)

- **Decision**:
  - Perfil `dev` (`application-dev.yml`, ativo por padrão se `SPRING_PROFILES_ACTIVE` não for definido): H2 em memória em modo compatível PostgreSQL (`jdbc:h2:mem:chamadosdb;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH`), console H2 habilitado, `hibernate.ddl-auto: create-drop`, `defer-datasource-initialization: true`, `sql.init.mode: always` executando `src/main/resources/data.sql`.
  - Perfil `prod` (`application-prod.yml`): PostgreSQL (`org.postgresql.Driver`), `hibernate.ddl-auto: ${JPA_DDL_AUTO:update}` (permitindo alternar para `validate` via variável de ambiente), console H2 desabilitado, `sql.init.mode: never`.
  - Docker: `Dockerfile` multi-stage (`eclipse-temurin:21-jdk-alpine` → `eclipse-temurin:21-jre-alpine`, usuário não-root) + `docker-compose.yml` orquestrando `postgres:16-alpine` (com `healthcheck` via `pg_isready` e volume persistente) e o serviço `api` (com volume de anexos e variáveis via `.env`).
- **Rationale**:
  - Configurar o H2 com `MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE` reduz drasticamente divergências de SQL/DDL entre `dev` e `prod`, permitindo que o mesmo `data.sql` seja portável para ambos os bancos.
- **Alternatives considered**:
  - *Flyway/Liquibase*: não solicitado nesta entrega e o usuário especificou explicitamente `ddl-auto: update` ou `validate` em `prod` e `data.sql` em `dev`; pode ser evoluído futuramente sem quebrar o modelo.
