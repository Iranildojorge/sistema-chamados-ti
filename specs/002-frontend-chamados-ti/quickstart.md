# Quickstart & Validation Guide: Monorepo Full-Stack (Backend + Frontend Angular)

**Feature**: `002-frontend-chamados-ti`  
**Prerequisites**:
- Java 21 LTS (`backend/mvnw.cmd` ou `./mvnw`)
- Node.js (`v26.13.0` verificado) e npm (`11.20.0` verificado)
- Docker & Docker Compose (para validação containerizada dos 3 serviços)

---

## 1. Execução em Desenvolvimento Local (Proxy `/api/**` → `8080`)

### 1.1 Subir o Backend (perfil `dev` com H2 + `data.sql`)
```powershell
cd backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```
- API disponível em `http://localhost:8080`
- Swagger UI em `http://localhost:8080/swagger-ui/index.html`

### 1.2 Subir o Frontend Angular (porta `4200` com `proxy.conf.json`)
```powershell
cd frontend
npm install
npm start
```
- Aplicação disponível em `http://localhost:4200`
- Requisições `/api/**` são encaminhadas pelo Angular dev server para `http://localhost:8080`.

### 1.3 Verificações Automatizadas (Backend + Frontend)
```powershell
# Backend (testes JUnit/MockMvc)
cd backend; .\mvnw.cmd test

# Frontend (testes unitários/componentes + build de produção)
cd frontend; npm test -- --watch=false; npm run build
```

---

## 2. Execução Containerizada (Docker Compose com 3 Serviços)

Na raiz do repositório:
```powershell
docker compose up -d --build
docker compose ps
```
- **db**: PostgreSQL `16-alpine` (porta `5432`) com volume `pgdata` e healthcheck `pg_isready`.
- **backend**: API Spring Boot (`prod`, porta `8080`) com volume `anexos_data` e healthcheck `/v3/api-docs`.
- **frontend**: Nginx servindo build Angular (`dist/*/browser`, porta `${FRONTEND_PORT:-4200}:80`) com proxy reverso `/api/` → `http://backend:8080/api/`.

Acesse no navegador: `http://localhost:4200`

---

## 3. Roteiro de Validação Manual End-to-End (Por Perfil)

1. **Autenticação e JWT em Memória (`US1`)**:
   - Acessar `http://localhost:4200` → redireciona para `/login`.
   - Testar senha incorreta → verificar alerta `401` sem gravação no `localStorage`/`sessionStorage`.
   - Autenticar como `solicitante1@uea.edu.br` / `Solicitante@123` → confirmar redirecionamento para `/solicitante/chamados` e ausência de token em `localStorage`/`sessionStorage`.
   - Tentar acessar `/admin/relatorios` pela barra de endereço → confirmar bloqueio `403`.
2. **Solicitante (`US2`)**:
   - Abrir novo chamado com categoria ativa e anexo `PNG`/`PDF` <= 5 MB → confirmar retorno do protocolo e exibição na tabela.
   - Filtrar listagem (inclusive combinação sem resultado para validar estado vazio).
   - Abrir chamado em `AGUARDANDO_CONFIRMACAO` (`CH-20261206-0004` do `data.sql`) → testar validação de motivo obrigatório ao reabrir e confirmação em outro chamado.
   - Acessar `Notificações`, marcar uma como lida e validar contador atualizado.
3. **Atendente (`US3`)**:
   - Autenticar como `atendente@uea.edu.br` / `Atendente@123`.
   - Usar `Abrir no Balcão`, buscar `SOL001`, criar chamado e na fila editar/encaminhar enquanto `ABERTO`.
4. **Técnico (`US4`)**:
   - Autenticar como `tecnico1@uea.edu.br` / `Tecnico@123`.
   - Filtrar fila, clicar `Assumir Chamado` (confirmar transição para `EM_ATENDIMENTO` e movimentação para `Meus Atendimentos`), registrar diagnóstico/solução e confirmar mudança para `AGUARDANDO_CONFIRMACAO`.
   - Simular concorrência (dois técnicos assumindo o mesmo chamado) → validar tratamento visual `409` e atualização automática da fila.
5. **Administrador (`US5`)**:
   - Autenticar como `admin@uea.edu.br` / `Admin@123`.
   - Em `Gerenciar Categorias`, tentar excluir categoria com chamados vinculados (ex.: `Hardware`) → validar alerta `409 Conflict` e acionar a desativação sugerida.
   - Em `Gerenciar Usuários` e `Gerenciar Equipes`, validar criação, edição, ativação/desativação e conflito `409` de matrícula/e-mail duplicado.
   - Em `Relatórios e Indicadores`, validar filtro com `dataInicio > dataFim` (`400`), visualizar KPIs e baixar `PDF` e `CSV`.
