package br.edu.uea.chamados.service;

import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.domain.model.Anexo;
import br.edu.uea.chamados.domain.model.Categoria;
import br.edu.uea.chamados.domain.model.Chamado;
import br.edu.uea.chamados.domain.model.Equipe;
import br.edu.uea.chamados.domain.model.Notificacao;
import br.edu.uea.chamados.domain.model.Solicitante;
import br.edu.uea.chamados.domain.model.Tecnico;
import br.edu.uea.chamados.exception.BusinessConflictException;
import br.edu.uea.chamados.exception.BusinessValidationException;
import br.edu.uea.chamados.exception.ForbiddenOperationException;
import br.edu.uea.chamados.repository.AnexoRepository;
import br.edu.uea.chamados.repository.CategoriaRepository;
import br.edu.uea.chamados.repository.ChamadoRepository;
import br.edu.uea.chamados.repository.EquipeRepository;
import br.edu.uea.chamados.repository.HistoricoChamadoRepository;
import br.edu.uea.chamados.repository.NotificacaoRepository;
import br.edu.uea.chamados.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class AdminAndRelatorioServiceTest {

    @Autowired
    private EquipeService equipeService;

    @Autowired
    private CategoriaService categoriaService;

    @Autowired
    private UsuarioService usuarioService;

    @Autowired
    private ChamadoService chamadoService;

    @Autowired
    private RelatorioService relatorioService;

    @Autowired
    private AnexoService anexoService;

    @Autowired
    private NotificacaoService notificacaoService;

    @Autowired
    private NotificacaoRepository notificacaoRepository;

    @Autowired
    private AnexoRepository anexoRepository;

    @Autowired
    private HistoricoChamadoRepository historicoChamadoRepository;

    @Autowired
    private ChamadoRepository chamadoRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private EquipeRepository equipeRepository;

    private Equipe equipe;
    private Categoria categoriaEmUso;
    private Categoria categoriaSemUso;
    private Solicitante solicitante;
    private Tecnico tecnico;

    @BeforeEach
    void setUp() {
        notificacaoRepository.deleteAll();
        anexoRepository.deleteAll();
        historicoChamadoRepository.deleteAll();
        chamadoRepository.deleteAll();
        categoriaRepository.deleteAll();
        usuarioRepository.deleteAll();
        equipeRepository.deleteAll();

        equipe = equipeService.criar("Suporte Corporativo", "TI");
        categoriaEmUso = categoriaService.criar("Sistemas", equipe.getId());
        categoriaSemUso = categoriaService.criar("Telefonia", equipe.getId());

        solicitante = (Solicitante) usuarioService.criar(
                "Lucas Solicitante", "SOL200", "lucas@uea.edu.br", "Senha@123",
                Papel.SOLICITANTE, "Compras", "92988887777", null, null, null
        );
        tecnico = (Tecnico) usuarioService.criar(
                "Rafael Técnico", "TEC200", "rafael@uea.edu.br", "Senha@123",
                Papel.TECNICO, null, null, "Sistemas", equipe.getId(), null
        );
    }

    @Test
    @DisplayName("H10: Deve impedir cadastro de usuário com matrícula ou e-mail duplicado")
    void deveImpedirCadastroUsuarioDuplicado() {
        assertThatThrownBy(() -> usuarioService.criar(
                "Outro", "SOL200", "outro@uea.edu.br", "Senha@123",
                Papel.SOLICITANTE, "Compras", null, null, null, null
        )).isInstanceOf(BusinessConflictException.class)
                .hasMessageContaining("matrícula");

        assertThatThrownBy(() -> usuarioService.criar(
                "Outro", "SOL201", "LUCAS@uea.edu.br", "Senha@123",
                Papel.SOLICITANTE, "Compras", null, null, null, null
        )).isInstanceOf(BusinessConflictException.class)
                .hasMessageContaining("e-mail");
    }

    @Test
    @DisplayName("H11: Deve bloquear exclusão de categoria vinculada, permitir desativação e bloquear novos chamados com ela")
    void deveBloquearExclusaoCategoriaVinculadaEPermitirDesativacao() {
        Chamado chamado = chamadoService.abrirComoSolicitante(
                solicitante.getId(), "Erro no ERP", "Tela branca ao emitir NF.", null,
                "Compras", categoriaEmUso.getId(), Prioridade.ALTA
        );

        // Exclusão de categoria em uso é bloqueada (409)
        assertThatThrownBy(() -> categoriaService.excluir(categoriaEmUso.getId()))
                .isInstanceOf(BusinessConflictException.class)
                .hasMessageContaining("chamados vinculados");

        // Desativação é permitida e preserva chamado existente
        Categoria desativada = categoriaService.desativar(categoriaEmUso.getId());
        assertThat(desativada.isAtiva()).isFalse();
        assertThat(chamadoRepository.findById(chamado.getId())).isPresent();

        // Novo chamado com categoria desativada é bloqueado
        assertThatThrownBy(() -> chamadoService.abrirComoSolicitante(
                solicitante.getId(), "Outro erro", "Descrição", null,
                "Compras", categoriaEmUso.getId(), Prioridade.MEDIA
        )).isInstanceOf(BusinessConflictException.class)
                .hasMessageContaining("desativada");

        // Categoria sem chamados vinculados pode ser excluída
        categoriaService.excluir(categoriaSemUso.getId());
        assertThat(categoriaRepository.findById(categoriaSemUso.getId())).isEmpty();
    }

    @Test
    @DisplayName("H12: Deve calcular indicadores exatos, validar período e exportar PDF e CSV válidos")
    void deveGerarIndicadoresEExportarPdfECsv() {
        Chamado c1 = chamadoService.abrirComoSolicitante(
                solicitante.getId(), "Erro login", "Não autentica no portal.", null,
                "Compras", categoriaEmUso.getId(), Prioridade.ALTA
        );
        chamadoService.assumirChamado(c1.getId(), tecnico.getId());
        chamadoService.registrarSolucao(c1.getId(), tecnico.getId(), "Cache", "Resetada sessão.");
        chamadoService.reabrirChamado(c1.getId(), solicitante.getId(), "Voltou a falhar.");
        chamadoService.assumirChamado(c1.getId(), tecnico.getId());
        chamadoService.registrarSolucao(c1.getId(), tecnico.getId(), "Permissão", "Corrigido perfil.");
        chamadoService.confirmarResolucao(c1.getId(), solicitante.getId(), "Resolvido.");

        chamadoService.abrirComoSolicitante(
                solicitante.getId(), "Dúvida relatório", "Como filtrar por mês?", null,
                "Compras", categoriaEmUso.getId(), Prioridade.BAIXA
        );

        // Período invertido -> 400
        LocalDateTime agora = LocalDateTime.now();
        assertThatThrownBy(() -> relatorioService.gerarIndicadores(
                agora.plusDays(2), agora, null, null, null, null
        )).isInstanceOf(BusinessValidationException.class);

        // Indicadores consolidados
        RelatorioService.IndicadoresResult ind = relatorioService.gerarIndicadores(
                agora.minusHours(1), agora.plusHours(1), null, null, null, null
        );
        assertThat(ind.totalChamados()).isEqualTo(2);
        assertThat(ind.concluidos()).isEqualTo(1);
        assertThat(ind.pendentes()).isEqualTo(1);
        assertThat(ind.totalReaberturas()).isEqualTo(1);
        assertThat(ind.taxaReaberturaPercentual()).isEqualTo(50.0);
        assertThat(ind.tempoMedioAtendimentoMinutos()).isGreaterThanOrEqualTo(0.0);

        // Período sem chamados não dá divisão por zero
        RelatorioService.IndicadoresResult vazio = relatorioService.gerarIndicadores(
                agora.minusDays(30), agora.minusDays(20), null, null, null, null
        );
        assertThat(vazio.totalChamados()).isZero();
        assertThat(vazio.taxaReaberturaPercentual()).isZero();
        assertThat(vazio.tempoMedioAtendimentoMinutos()).isZero();

        // Exportação PDF válida (%PDF-)
        byte[] pdf = relatorioService.exportarPdf(agora.minusHours(1), agora.plusHours(1), null, null, null, null);
        assertThat(pdf).isNotEmpty();
        assertThat(new String(pdf, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");

        // Exportação CSV UTF-8 válida
        byte[] csvBytes = relatorioService.exportarCsv(agora.minusHours(1), agora.plusHours(1), null, null, null, null);
        String csv = new String(csvBytes, StandardCharsets.UTF_8);
        assertThat(csv).contains("Protocolo,Titulo,Status,Prioridade");
        assertThat(csv).contains(c1.getProtocolo());
        assertThat(csv).contains("Taxa de Reabertura (%),50.0");
    }

    @Test
    @DisplayName("Anexos e Notificações: Deve validar formato, salvar/baixar anexo e isolar leitura de notificação")
    void deveValidarAnexoEControleDeNotificacoes() {
        Chamado chamado = chamadoService.abrirComoSolicitante(
                solicitante.getId(), "Tela azul", "Reiniciou ao abrir sistema.", "PC-01",
                "Compras", categoriaEmUso.getId(), Prioridade.MEDIA
        );

        // Rejeita extensão inválida
        assertThatThrownBy(() -> anexoService.adicionarAnexo(
                chamado.getId(), solicitante.getId(), Papel.SOLICITANTE,
                "script.exe", "application/octet-stream", "abc".getBytes(StandardCharsets.UTF_8)
        )).isInstanceOf(BusinessValidationException.class);

        // Aceita anexo válido e permite download
        byte[] conteudo = "evidencia-teste".getBytes(StandardCharsets.UTF_8);
        Anexo salvo = anexoService.adicionarAnexo(
                chamado.getId(), solicitante.getId(), Papel.SOLICITANTE,
                "log-erro.txt", "text/plain", conteudo
        );
        AnexoService.AnexoDownload download = anexoService.baixarAnexo(
                chamado.getId(), salvo.getId(), solicitante.getId(), Papel.SOLICITANTE
        );
        assertThat(download.conteudo()).isEqualTo(conteudo);

        // Notificação gerada ao técnico não pode ser marcada como lida pelo solicitante
        Page<Notificacao> notifTecnico = notificacaoService.listarPorUsuario(tecnico.getId(), true, PageRequest.of(0, 20));
        assertThat(notifTecnico.getTotalElements()).isEqualTo(1);
        Notificacao n = notifTecnico.getContent().get(0);

        assertThatThrownBy(() -> notificacaoService.marcarComoLida(n.getId(), solicitante.getId()))
                .isInstanceOf(ForbiddenOperationException.class);

        Notificacao lida = notificacaoService.marcarComoLida(n.getId(), tecnico.getId());
        assertThat(lida.isLida()).isTrue();
    }
}
