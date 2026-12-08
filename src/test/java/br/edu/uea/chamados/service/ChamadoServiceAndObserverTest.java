package br.edu.uea.chamados.service;

import br.edu.uea.chamados.domain.enums.AcaoHistorico;
import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.domain.enums.StatusChamado;
import br.edu.uea.chamados.domain.model.Atendente;
import br.edu.uea.chamados.domain.model.Categoria;
import br.edu.uea.chamados.domain.model.Chamado;
import br.edu.uea.chamados.domain.model.Equipe;
import br.edu.uea.chamados.domain.model.HistoricoChamado;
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
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class ChamadoServiceAndObserverTest {

    @Autowired
    private ChamadoService chamadoService;

    @Autowired
    private EquipeService equipeService;

    @Autowired
    private CategoriaService categoriaService;

    @Autowired
    private UsuarioService usuarioService;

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

    private Equipe equipeN1;
    private Equipe equipeRedes;
    private Categoria catHardware;
    private Categoria catSemEquipe;
    private Solicitante solicitante1;
    private Solicitante solicitante2;
    private Tecnico tecnico1;
    private Tecnico tecnico2;
    private Atendente atendente;

    @BeforeEach
    void setUp() {
        notificacaoRepository.deleteAll();
        anexoRepository.deleteAll();
        historicoChamadoRepository.deleteAll();
        chamadoRepository.deleteAll();
        categoriaRepository.deleteAll();
        usuarioRepository.deleteAll();
        equipeRepository.deleteAll();

        equipeN1 = equipeService.criar("Suporte N1", "Infraestrutura");
        equipeRedes = equipeService.criar("Redes", "Conectividade");

        catHardware = categoriaService.criar("Hardware", equipeN1.getId());
        catSemEquipe = categoriaService.criar("Outros", null);

        solicitante1 = (Solicitante) usuarioService.criar(
                "Maria Solicitante", "SOL001", "maria@uea.edu.br", "Senha@123",
                Papel.SOLICITANTE, "Financeiro", "92999990001", null, null, null
        );
        solicitante2 = (Solicitante) usuarioService.criar(
                "Pedro Solicitante", "SOL002", "pedro@uea.edu.br", "Senha@123",
                Papel.SOLICITANTE, "RH", "92999990002", null, null, null
        );
        tecnico1 = (Tecnico) usuarioService.criar(
                "Carlos Técnico", "TEC001", "carlos@uea.edu.br", "Senha@123",
                Papel.TECNICO, null, null, "Hardware", equipeN1.getId(), null
        );
        tecnico2 = (Tecnico) usuarioService.criar(
                "Joana Técnica", "TEC002", "joana@uea.edu.br", "Senha@123",
                Papel.TECNICO, null, null, "Redes", equipeRedes.getId(), null
        );
        atendente = (Atendente) usuarioService.criar(
                "Ana Atendente", "ATD001", "ana@uea.edu.br", "Senha@123",
                Papel.ATENDENTE, null, null, null, null, "3100"
        );
    }

    @Test
    @DisplayName("Ciclo completo H1 -> H5 -> H6 -> H3 (Reabertura) -> H5 -> H6 -> H3 (Conclusão) com Observer gravando Histórico e Notificações")
    void deveExecutarCicloCompletoComObserverGravandoHistoricoENotificacoes() {
        // H1: Abertura pelo solicitante
        Chamado chamado = chamadoService.abrirComoSolicitante(
                solicitante1.getId(),
                "Monitor piscando",
                "Tela do monitor oscila ao abrir planilhas.",
                "MON-FIN-09",
                "Financeiro",
                catHardware.getId(),
                Prioridade.ALTA
        );

        assertThat(chamado.getId()).isNotNull();
        assertThat(chamado.getProtocolo()).startsWith("CH-");
        assertThat(chamado.getStatus()).isEqualTo(StatusChamado.ABERTO);

        // Observer gravou histórico de abertura e notificou técnico da equipe N1
        List<HistoricoChamado> histPosAbertura = historicoChamadoRepository.findByChamadoIdOrderByDataHoraAsc(chamado.getId());
        assertThat(histPosAbertura).hasSize(1);
        assertThat(histPosAbertura.get(0).getAcao()).isEqualTo(AcaoHistorico.ABERTURA);
        assertThat(notificacaoService.listarPorUsuario(tecnico1.getId(), true, PageRequest.of(0, 20)).getTotalElements()).isEqualTo(1);

        // H5: Técnico 1 assume chamado
        Chamado assumido = chamadoService.assumirChamado(chamado.getId(), tecnico1.getId());
        assertThat(assumido.getStatus()).isEqualTo(StatusChamado.EM_ATENDIMENTO);
        assertThat(assumido.getTecnico().getId()).isEqualTo(tecnico1.getId());

        // H5: Dupla atribuição bloqueada
        assertThatThrownBy(() -> chamadoService.assumirChamado(chamado.getId(), tecnico2.getId()))
                .isInstanceOf(BusinessConflictException.class)
                .hasMessageContaining("já assumido");

        // H6: Outro técnico não pode registrar solução
        assertThatThrownBy(() -> chamadoService.registrarSolucao(chamado.getId(), tecnico2.getId(), "Diag", "Troca cabo"))
                .isInstanceOf(ForbiddenOperationException.class);

        // H6: Solução em branco é recusada
        assertThatThrownBy(() -> chamadoService.registrarSolucao(chamado.getId(), tecnico1.getId(), "Diag", "   "))
                .isInstanceOf(BusinessValidationException.class)
                .hasMessageContaining("obrigatória");

        // H6: Técnico responsável registra solução -> AGUARDANDO_CONFIRMACAO
        Chamado aguardando = chamadoService.registrarSolucao(
                chamado.getId(), tecnico1.getId(), "Cabo HDMI danificado", "Substituído cabo HDMI."
        );
        assertThat(aguardando.getStatus()).isEqualTo(StatusChamado.AGUARDANDO_CONFIRMACAO);

        // H3: Outro solicitante não pode confirmar/reabrir
        assertThatThrownBy(() -> chamadoService.confirmarResolucao(chamado.getId(), solicitante2.getId(), "ok"))
                .isInstanceOf(ForbiddenOperationException.class);

        // H3: Reabertura exige motivo
        assertThatThrownBy(() -> chamadoService.reabrirChamado(chamado.getId(), solicitante1.getId(), ""))
                .isInstanceOf(BusinessValidationException.class)
                .hasMessageContaining("motivo");

        // H3: Solicitante reabre com motivo -> REABERTO, limpa técnico e volta à fila
        Chamado reaberto = chamadoService.reabrirChamado(chamado.getId(), solicitante1.getId(), "O monitor voltou a piscar.");
        assertThat(reaberto.getStatus()).isEqualTo(StatusChamado.REABERTO);
        assertThat(reaberto.getTecnico()).isNull();

        Page<Chamado> fila = chamadoService.listarFila(null, null, null, null, PageRequest.of(0, 20));
        assertThat(fila.getContent()).extracting(Chamado::getId).contains(chamado.getId());

        // Novo ciclo: Técnico 2 assume, registra solução e Solicitante 1 confirma -> CONCLUIDO
        chamadoService.assumirChamado(chamado.getId(), tecnico2.getId());
        chamadoService.registrarSolucao(chamado.getId(), tecnico2.getId(), "Fonte instável", "Trocado monitor completo.");
        Chamado concluido = chamadoService.confirmarResolucao(chamado.getId(), solicitante1.getId(), "Funcionando perfeitamente.");

        assertThat(concluido.getStatus()).isEqualTo(StatusChamado.CONCLUIDO);
        assertThat(concluido.getDataEncerramento()).isNotNull();

        // Não permite reabrir após CONCLUIDO
        assertThatThrownBy(() -> chamadoService.reabrirChamado(chamado.getId(), solicitante1.getId(), "Tentativa"))
                .isInstanceOf(BusinessConflictException.class);

        // Observer registrou todas as 7 movimentações cronológicas no histórico
        List<HistoricoChamado> historicoFinal = historicoChamadoRepository.findByChamadoIdOrderByDataHoraAsc(chamado.getId());
        assertThat(historicoFinal).hasSize(7);
        assertThat(historicoFinal).extracting(HistoricoChamado::getAcao).containsExactly(
                AcaoHistorico.ABERTURA,
                AcaoHistorico.ASSUNCAO,
                AcaoHistorico.REGISTRO_SOLUCAO,
                AcaoHistorico.REABERTURA,
                AcaoHistorico.ASSUNCAO,
                AcaoHistorico.REGISTRO_SOLUCAO,
                AcaoHistorico.CONFIRMACAO_RESOLUCAO
        );

        // Solicitante recebeu notificações das 2 assunções e 2 soluções (4); Técnico 2 recebeu notificação da conclusão
        Page<Notificacao> notifSolicitante = notificacaoService.listarPorUsuario(solicitante1.getId(), false, PageRequest.of(0, 20));
        assertThat(notifSolicitante.getTotalElements()).isEqualTo(4);
        Page<Notificacao> notifTecnico2 = notificacaoService.listarPorUsuario(tecnico2.getId(), false, PageRequest.of(0, 20));
        assertThat(notifTecnico2.getContent()).anyMatch(n -> n.getMensagem().contains("CONCLUIDO"));
    }

    @Test
    @DisplayName("H5 / SC-003: Concorrência simultânea na assunção garante zero dupla atribuição")
    void deveImpedirDuplaAtribuicaoEmAssuncaoConcorrenteSimultanea() throws Exception {
        Chamado chamado = chamadoService.abrirComoSolicitante(
                solicitante1.getId(),
                "Rede instável",
                "Queda frequente de Wi-Fi.",
                null,
                "Financeiro",
                catHardware.getId(),
                Prioridade.ALTA
        );

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        Callable<Boolean> tarefaTecnico1 = () -> {
            ready.countDown();
            start.await(5, TimeUnit.SECONDS);
            try {
                chamadoService.assumirChamado(chamado.getId(), tecnico1.getId());
                return true;
            } catch (BusinessConflictException | ObjectOptimisticLockingFailureException
                     | PessimisticLockingFailureException ex) {
                return false;
            }
        };

        Callable<Boolean> tarefaTecnico2 = () -> {
            ready.countDown();
            start.await(5, TimeUnit.SECONDS);
            try {
                chamadoService.assumirChamado(chamado.getId(), tecnico2.getId());
                return true;
            } catch (BusinessConflictException | ObjectOptimisticLockingFailureException
                     | PessimisticLockingFailureException ex) {
                return false;
            }
        };

        Future<Boolean> f1 = pool.submit(tarefaTecnico1);
        Future<Boolean> f2 = pool.submit(tarefaTecnico2);
        assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
        start.countDown();

        List<Boolean> resultados = new ArrayList<>();
        resultados.add(f1.get(10, TimeUnit.SECONDS));
        resultados.add(f2.get(10, TimeUnit.SECONDS));
        pool.shutdownNow();

        // Exatamente 1 técnico assume com sucesso e o outro é bloqueado
        assertThat(resultados).containsExactlyInAnyOrder(true, false);

        Chamado finalChamado = chamadoRepository.findById(chamado.getId()).orElseThrow();
        assertThat(finalChamado.getStatus()).isEqualTo(StatusChamado.EM_ATENDIMENTO);
        assertThat(finalChamado.getTecnico()).isNotNull();

        List<HistoricoChamado> historicos = historicoChamadoRepository.findByChamadoIdOrderByDataHoraAsc(chamado.getId());
        long qtdAssuncoes = historicos.stream().filter(h -> h.getAcao() == AcaoHistorico.ASSUNCAO).count();
        assertThat(qtdAssuncoes).isEqualTo(1);
    }

    @Test
    @DisplayName("H7, H8, H9, H4 e H2: Fluxo do atendente, ordenação da fila e isolamento de solicitante")
    void deveExecutarFluxoAtendenteOrdenacaoFilaEIsolamento() {
        // H7: Atendente abre em nome de solicitante por matrícula
        Chamado cBaixa = chamadoService.abrirComoAtendente(
                atendente.getId(), null, "SOL001",
                "Impressora sem toner", "Trocar cartucho.", "IMP-01", "Financeiro",
                catSemEquipe.getId(), Prioridade.BAIXA
        );
        assertThat(cBaixa.getAtendente().getId()).isEqualTo(atendente.getId());
        assertThat(cBaixa.getSolicitante().getId()).isEqualTo(solicitante1.getId());
        // Solicitante foi notificado quando aberto por atendente
        assertThat(notificacaoService.listarPorUsuario(solicitante1.getId(), true, PageRequest.of(0, 20)).getTotalElements())
                .isEqualTo(1);

        // H8: Categoria sem equipe e sem equipe informada bloqueia encaminhamento
        assertThatThrownBy(() -> chamadoService.classificarEEncaminhar(
                cBaixa.getId(), atendente.getId(), catSemEquipe.getId(), Prioridade.MEDIA, null, "Triagem"
        )).isInstanceOf(BusinessConflictException.class)
                .hasMessageContaining("Categoria sem equipe vinculada");

        // H8: Encaminhamento válido para equipe Redes notifica técnico da equipe destino
        Chamado encaminhado = chamadoService.classificarEEncaminhar(
                cBaixa.getId(), atendente.getId(), catSemEquipe.getId(), Prioridade.BAIXA, equipeRedes.getId(), "Encaminhado"
        );
        assertThat(encaminhado.getEquipe().getId()).isEqualTo(equipeRedes.getId());
        assertThat(notificacaoService.listarPorUsuario(tecnico2.getId(), true, PageRequest.of(0, 20)).getTotalElements())
                .isGreaterThanOrEqualTo(1);

        // H9: Atualiza enquanto ABERTO
        Chamado atualizado = chamadoService.atualizarDadosEnquantoAberto(
                cBaixa.getId(), atendente.getId(), "Impressora HP sem toner", null, null, null, null, null
        );
        assertThat(atualizado.getTitulo()).isEqualTo("Impressora HP sem toner");

        // Cria mais dois chamados para testar ordenação semântica da fila (ALTA > MEDIA > BAIXA)
        Chamado cMedia = chamadoService.abrirComoSolicitante(
                solicitante2.getId(), "VPN lenta", "Latência alta na VPN", null, "RH", catHardware.getId(), Prioridade.MEDIA
        );
        Chamado cAlta = chamadoService.abrirComoSolicitante(
                solicitante2.getId(), "Servidor fora", "ERP indisponível", null, "RH", catHardware.getId(), Prioridade.ALTA
        );

        // H4: Fila ordenada ALTA -> MEDIA -> BAIXA
        Page<Chamado> fila = chamadoService.listarFila(null, null, null, null, PageRequest.of(0, 20));
        assertThat(fila.getContent()).extracting(Chamado::getId).containsExactly(
                cAlta.getId(), cMedia.getId(), cBaixa.getId()
        );

        // H9: Após assumido (EM_ATENDIMENTO), atendente é bloqueado de editar ou encaminhar
        chamadoService.assumirChamado(cAlta.getId(), tecnico1.getId());
        assertThatThrownBy(() -> chamadoService.atualizarDadosEnquantoAberto(
                cAlta.getId(), atendente.getId(), "Novo título", null, null, null, null, null
        )).isInstanceOf(BusinessConflictException.class);
        assertThatThrownBy(() -> chamadoService.classificarEEncaminhar(
                cAlta.getId(), atendente.getId(), catHardware.getId(), Prioridade.ALTA, equipeN1.getId(), null
        )).isInstanceOf(BusinessConflictException.class);

        // H2: Solicitante 1 não pode consultar chamado do Solicitante 2
        assertThatThrownBy(() -> chamadoService.buscarPorId(cAlta.getId(), solicitante1.getId(), Papel.SOLICITANTE))
                .isInstanceOf(ForbiddenOperationException.class);

        // US11: Consulta filtrada com período invertido lança 400
        LocalDateTime agora = LocalDateTime.now();
        assertThatThrownBy(() -> chamadoService.consultarComFiltros(
                solicitante1.getId(), Papel.SOLICITANTE, null, null, null, null, null, null,
                agora.plusDays(1), agora, null, null, PageRequest.of(0, 20)
        )).isInstanceOf(BusinessValidationException.class);
    }
}
