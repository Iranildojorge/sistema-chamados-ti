-- ============================================================================
-- Dados iniciais de teste (Perfil DEV - H2 em modo PostgreSQL / Portável PG)
-- Credenciais (senhas BCrypt):
--   ADMIN       : admin@uea.edu.br        (ADM001) / Admin@123
--   ATENDENTE   : atendente@uea.edu.br    (ATD001) / Atendente@123
--   TECNICO 1   : tecnico1@uea.edu.br     (TEC001) / Tecnico@123
--   TECNICO 2   : tecnico2@uea.edu.br     (TEC002) / Tecnico@123
--   SOLICITANTE1: solicitante1@uea.edu.br (SOL001) / Solicitante@123
--   SOLICITANTE2: solicitante2@uea.edu.br (SOL002) / Solicitante@123
-- ============================================================================

-- 1. Equipes
INSERT INTO equipes (id, nome, setor, ativa, criado_em, atualizado_em) VALUES
('10000000-0000-0000-0000-000000000001', 'Suporte Nível 1', 'Infraestrutura', true, TIMESTAMP '2026-12-01 08:00:00', TIMESTAMP '2026-12-01 08:00:00'),
('10000000-0000-0000-0000-000000000002', 'Redes e Conectividade', 'Infraestrutura', true, TIMESTAMP '2026-12-01 08:00:00', TIMESTAMP '2026-12-01 08:00:00'),
('10000000-0000-0000-0000-000000000003', 'Sistemas Corporativos', 'Aplicações', true, TIMESTAMP '2026-12-01 08:00:00', TIMESTAMP '2026-12-01 08:00:00');

-- 2. Categorias (4 ativas + 1 inativa vinculada a chamado histórico)
INSERT INTO categorias (id, nome, ativa, equipe_responsavel_id, criado_em, atualizado_em) VALUES
('20000000-0000-0000-0000-000000000001', 'Hardware', true, '10000000-0000-0000-0000-000000000001', TIMESTAMP '2026-12-01 08:05:00', TIMESTAMP '2026-12-01 08:05:00'),
('20000000-0000-0000-0000-000000000002', 'Impressoras', true, '10000000-0000-0000-0000-000000000001', TIMESTAMP '2026-12-01 08:05:00', TIMESTAMP '2026-12-01 08:05:00'),
('20000000-0000-0000-0000-000000000003', 'Rede e Internet', true, '10000000-0000-0000-0000-000000000002', TIMESTAMP '2026-12-01 08:05:00', TIMESTAMP '2026-12-01 08:05:00'),
('20000000-0000-0000-0000-000000000004', 'Sistemas Internos', true, '10000000-0000-0000-0000-000000000003', TIMESTAMP '2026-12-01 08:05:00', TIMESTAMP '2026-12-01 08:05:00'),
('20000000-0000-0000-0000-000000000005', 'Legado Desativado', false, '10000000-0000-0000-0000-000000000003', TIMESTAMP '2026-12-01 08:05:00', TIMESTAMP '2026-12-02 09:00:00');

-- 3. Usuários base (herança JOINED)
INSERT INTO usuarios (id, nome, matricula, email, senha_hash, papel, ativo, criado_em, atualizado_em) VALUES
('30000000-0000-0000-0000-000000000001', 'Administrador TI', 'ADM001', 'admin@uea.edu.br', '$2a$10$5ITihGfWJfaLYTQm/g27fucsUqReTVm9tV6rYqdD09qrs0qXpWtQ.', 'ADMIN', true, TIMESTAMP '2026-12-01 08:10:00', TIMESTAMP '2026-12-01 08:10:00'),
('30000000-0000-0000-0000-000000000002', 'Ana Atendente', 'ATD001', 'atendente@uea.edu.br', '$2a$10$yIPViJv6uRHr0VMFvo8JRubSKtTUfN0kXd.jYPOPqvomFhA349AFW', 'ATENDENTE', true, TIMESTAMP '2026-12-01 08:10:00', TIMESTAMP '2026-12-01 08:10:00'),
('30000000-0000-0000-0000-000000000003', 'Carlos Técnico', 'TEC001', 'tecnico1@uea.edu.br', '$2a$10$gx9rHFKO6gTj8dIvPwEKceubMm.pEi/s4HA.4qA4.eMbuSEMq1Pe2', 'TECNICO', true, TIMESTAMP '2026-12-01 08:10:00', TIMESTAMP '2026-12-01 08:10:00'),
('30000000-0000-0000-0000-000000000004', 'Joana Redes', 'TEC002', 'tecnico2@uea.edu.br', '$2a$10$gx9rHFKO6gTj8dIvPwEKceubMm.pEi/s4HA.4qA4.eMbuSEMq1Pe2', 'TECNICO', true, TIMESTAMP '2026-12-01 08:10:00', TIMESTAMP '2026-12-01 08:10:00'),
('30000000-0000-0000-0000-000000000005', 'Maria Financeiro', 'SOL001', 'solicitante1@uea.edu.br', '$2a$10$F3R19qzkkEjQT1HRfDty4ODBj8h8Ds/glZY7WxiYEBHdQMKkNI5We', 'SOLICITANTE', true, TIMESTAMP '2026-12-01 08:10:00', TIMESTAMP '2026-12-01 08:10:00'),
('30000000-0000-0000-0000-000000000006', 'Pedro RH', 'SOL002', 'solicitante2@uea.edu.br', '$2a$10$F3R19qzkkEjQT1HRfDty4ODBj8h8Ds/glZY7WxiYEBHdQMKkNI5We', 'SOLICITANTE', true, TIMESTAMP '2026-12-01 08:10:00', TIMESTAMP '2026-12-01 08:10:00');

INSERT INTO administradores (id) VALUES
('30000000-0000-0000-0000-000000000001');

INSERT INTO atendentes (id, ramal) VALUES
('30000000-0000-0000-0000-000000000002', '3100');

INSERT INTO tecnicos (id, especialidade, equipe_id) VALUES
('30000000-0000-0000-0000-000000000003', 'Estações de Trabalho e Periféricos', '10000000-0000-0000-0000-000000000001'),
('30000000-0000-0000-0000-000000000004', 'Switches, VPN e Wi-Fi Corporativo', '10000000-0000-0000-0000-000000000002');

INSERT INTO solicitantes (id, setor, contato) VALUES
('30000000-0000-0000-0000-000000000005', 'Financeiro', '92999990001'),
('30000000-0000-0000-0000-000000000006', 'Recursos Humanos', '92999990002');

-- 4. Chamados nos 5 estados (ABERTO ALTA, ABERTO BAIXA, EM_ATENDIMENTO, AGUARDANDO_CONFIRMACAO, REABERTO, CONCLUIDO)
INSERT INTO chamados (
    id, protocolo, titulo, descricao, equipamento, setor, data_abertura, data_encerramento,
    prioridade, status, diagnostico, solucao, solicitante_id, tecnico_id, atendente_id, categoria_id, equipe_id, version
) VALUES
(
    '40000000-0000-0000-0000-000000000001', 'CH-20261205-0001',
    'Queda total da rede cabeada no Financeiro',
    'Todos os pontos de rede da sala 204 perderam conexão com o servidor interno.',
    'SWITCH-FIN-02', 'Financeiro', TIMESTAMP '2026-12-05 09:00:00', NULL,
    'ALTA', 'ABERTO', NULL, NULL,
    '30000000-0000-0000-0000-000000000005', NULL, NULL,
    '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 0
),
(
    '40000000-0000-0000-0000-000000000002', 'CH-20261205-0002',
    'Troca de toner da impressora multifuncional',
    'Impressora do RH exibindo alerta de toner baixo na bandeja principal.',
    'IMP-RH-01', 'Recursos Humanos', TIMESTAMP '2026-12-05 10:30:00', NULL,
    'BAIXA', 'ABERTO', NULL, NULL,
    '30000000-0000-0000-0000-000000000006', NULL, '30000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 0
),
(
    '40000000-0000-0000-0000-000000000003', 'CH-20261206-0003',
    'Computador apresentando lentidão extrema',
    'Estação trava ao abrir planilhas de fechamento mensal e navegador.',
    'PC-FIN-14', 'Financeiro', TIMESTAMP '2026-12-06 08:15:00', NULL,
    'MEDIA', 'EM_ATENDIMENTO', NULL, NULL,
    '30000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000003', NULL,
    '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 1
),
(
    '40000000-0000-0000-0000-000000000004', 'CH-20261206-0004',
    'VPN desconectando a cada 10 minutos',
    'Acesso remoto corporativo cai durante reuniões e envio de documentos.',
    'NB-RH-07', 'Recursos Humanos', TIMESTAMP '2026-12-06 11:00:00', NULL,
    'ALTA', 'AGUARDANDO_CONFIRMACAO',
    'Perfil de gateway VPN desatualizado no cliente.',
    'Atualizado cliente VPN para v4.2 e renovado certificado digital.',
    '30000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000004', NULL,
    '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 2
),
(
    '40000000-0000-0000-0000-000000000005', 'CH-20261206-0005',
    'Erro ao emitir relatório no ERP interno',
    'Tela exibe erro de permissão ao exportar folha de pagamento.',
    'ERP-WEB', 'Recursos Humanos', TIMESTAMP '2026-12-06 14:00:00', NULL,
    'ALTA', 'REABERTO',
    'Cache de sessão corrompido.',
    'Limpeza de cache e reatribuição de perfil.',
    '30000000-0000-0000-0000-000000000006', NULL, NULL,
    '20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000003', 3
),
(
    '40000000-0000-0000-0000-000000000006', 'CH-20261204-0006',
    'Migração de arquivo do sistema legado',
    'Exportação de histórico financeiro do módulo legado para consulta.',
    'SYS-LEG-01', 'Financeiro', TIMESTAMP '2026-12-04 09:00:00', TIMESTAMP '2026-12-04 11:30:00',
    'MEDIA', 'CONCLUIDO',
    'Base legada em modo somente leitura.',
    'Exportado relatório consolidado e validado com o solicitante.',
    '30000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000003', NULL,
    '20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000003', 3
);

-- 5. Histórico de movimentações
INSERT INTO historico_chamados (id, chamado_id, autor_id, data_hora, acao, status_anterior, status_novo, observacao) VALUES
('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000005', TIMESTAMP '2026-12-05 09:00:00', 'ABERTURA', NULL, 'ABERTO', 'Chamado aberto pelo solicitante.'),
('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', TIMESTAMP '2026-12-05 10:30:00', 'ABERTURA', NULL, 'ABERTO', 'Chamado registrado no balcão em nome de Pedro RH.'),
('50000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000005', TIMESTAMP '2026-12-06 08:15:00', 'ABERTURA', NULL, 'ABERTO', 'Chamado aberto pelo solicitante.'),
('50000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000003', TIMESTAMP '2026-12-06 08:40:00', 'ASSUNCAO', 'ABERTO', 'EM_ATENDIMENTO', 'Chamado assumido pelo técnico Carlos Técnico.'),
('50000000-0000-0000-0000-000000000005', '40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000006', TIMESTAMP '2026-12-06 11:00:00', 'ABERTURA', NULL, 'ABERTO', 'Chamado aberto pelo solicitante.'),
('50000000-0000-0000-0000-000000000006', '40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000004', TIMESTAMP '2026-12-06 11:15:00', 'ASSUNCAO', 'ABERTO', 'EM_ATENDIMENTO', 'Chamado assumido pela técnica Joana Redes.'),
('50000000-0000-0000-0000-000000000007', '40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000004', TIMESTAMP '2026-12-06 12:00:00', 'REGISTRO_SOLUCAO', 'EM_ATENDIMENTO', 'AGUARDANDO_CONFIRMACAO', 'Atualizado cliente VPN para v4.2 e renovado certificado digital.'),
('50000000-0000-0000-0000-000000000008', '40000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000006', TIMESTAMP '2026-12-06 14:00:00', 'ABERTURA', NULL, 'ABERTO', 'Chamado aberto pelo solicitante.'),
('50000000-0000-0000-0000-000000000009', '40000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000006', TIMESTAMP '2026-12-06 16:00:00', 'REABERTURA', 'AGUARDANDO_CONFIRMACAO', 'REABERTO', 'Problema não resolvido. Motivo: Erro voltou ao gerar folha de dezembro.'),
('50000000-0000-0000-0000-000000000010', '40000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000005', TIMESTAMP '2026-12-04 09:00:00', 'ABERTURA', NULL, 'ABERTO', 'Chamado aberto pelo solicitante.'),
('50000000-0000-0000-0000-000000000011', '40000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000005', TIMESTAMP '2026-12-04 11:30:00', 'CONFIRMACAO_RESOLUCAO', 'AGUARDANDO_CONFIRMACAO', 'CONCLUIDO', 'Resolução confirmada pelo solicitante.');

-- 6. Notificações iniciais
INSERT INTO notificacoes (id, chamado_id, destinatario_id, mensagem, data_envio, lida) VALUES
('60000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000004', 'Novo chamado CH-20261205-0001 aberto com status ABERTO.', TIMESTAMP '2026-12-05 09:00:00', false),
('60000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000005', 'Chamado CH-20261206-0003 assumido por um técnico e alterado para EM_ATENDIMENTO.', TIMESTAMP '2026-12-06 08:40:00', false),
('60000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000006', 'Solução registrada para o chamado CH-20261206-0004. Status alterado para AGUARDANDO_CONFIRMACAO.', TIMESTAMP '2026-12-06 12:00:00', false),
('60000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000003', 'Resolução do chamado CH-20261204-0006 confirmada pelo solicitante. Status: CONCLUIDO.', TIMESTAMP '2026-12-04 11:30:00', true);
