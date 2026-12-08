package br.edu.uea.chamados.domain;

import br.edu.uea.chamados.domain.enums.AcaoHistorico;
import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.domain.enums.StatusChamado;
import br.edu.uea.chamados.domain.model.Administrador;
import br.edu.uea.chamados.domain.model.Anexo;
import br.edu.uea.chamados.domain.model.Atendente;
import br.edu.uea.chamados.domain.model.Categoria;
import br.edu.uea.chamados.domain.model.Chamado;
import br.edu.uea.chamados.domain.model.Equipe;
import br.edu.uea.chamados.domain.model.HistoricoChamado;
import br.edu.uea.chamados.domain.model.Notificacao;
import br.edu.uea.chamados.domain.model.Solicitante;
import br.edu.uea.chamados.domain.model.Tecnico;
import br.edu.uea.chamados.domain.model.Usuario;
import br.edu.uea.chamados.repository.AdministradorRepository;
import br.edu.uea.chamados.repository.AnexoRepository;
import br.edu.uea.chamados.repository.AtendenteRepository;
import br.edu.uea.chamados.repository.CategoriaRepository;
import br.edu.uea.chamados.repository.ChamadoRepository;
import br.edu.uea.chamados.repository.EquipeRepository;
import br.edu.uea.chamados.repository.HistoricoChamadoRepository;
import br.edu.uea.chamados.repository.NotificacaoRepository;
import br.edu.uea.chamados.repository.SolicitanteRepository;
import br.edu.uea.chamados.repository.TecnicoRepository;
import br.edu.uea.chamados.repository.UsuarioRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
class DomainRepositoryTest {

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private EquipeRepository equipeRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private SolicitanteRepository solicitanteRepository;

    @Autowired
    private TecnicoRepository tecnicoRepository;

    @Autowired
    private AtendenteRepository atendenteRepository;

    @Autowired
    private AdministradorRepository administradorRepository;

    @Autowired
    private ChamadoRepository chamadoRepository;

    @Autowired
    private HistoricoChamadoRepository historicoChamadoRepository;

    @Autowired
    private AnexoRepository anexoRepository;

    @Autowired
    private NotificacaoRepository notificacaoRepository;

    @Test
    @DisplayName("Deve persistir e consultar um chamado completo com categoria, histórico, anexo e notificação")
    void devePersistirEConsultarChamadoCompletoComHistoricoECategoria() {
        // Arrange: Equipe, Categoria e perfis de usuários (herança JOINED)
        Equipe equipe = equipeRepository.save(new Equipe("Suporte Nível 1", "Infraestrutura"));
        Categoria categoria = categoriaRepository.save(new Categoria("Hardware", equipe));

        Solicitante solicitante = solicitanteRepository.save(
                new Solicitante("Maria Souza", "SOL100", "maria.souza@uea.edu.br", "$2a$10$hashSolicitante", "Financeiro", "92999990001")
        );
        Tecnico tecnico = tecnicoRepository.save(
                new Tecnico("Carlos Silva", "TEC100", "carlos.silva@uea.edu.br", "$2a$10$hashTecnico", "Estações de Trabalho", equipe)
        );
        Atendente atendente = atendenteRepository.save(
                new Atendente("Ana Costa", "ATD100", "ana.costa@uea.edu.br", "$2a$10$hashAtendente", "3100")
        );
        Administrador admin = administradorRepository.save(
                new Administrador("João Admin", "ADM100", "admin@uea.edu.br", "$2a$10$hashAdmin")
        );

        // Arrange: Chamado completo
        Chamado chamado = new Chamado();
        chamado.setProtocolo("CH-20261207-0001");
        chamado.setTitulo("Computador não liga");
        chamado.setDescricao("Estação de trabalho do setor financeiro não apresenta sinal de vídeo ao ligar.");
        chamado.setEquipamento("PC-FIN-042");
        chamado.setSetor("Financeiro");
        chamado.setPrioridade(Prioridade.ALTA);
        chamado.setStatus(StatusChamado.ABERTO);
        chamado.setSolicitante(solicitante);
        chamado.setAtendente(atendente);
        chamado.setTecnico(tecnico);
        chamado.setCategoria(categoria);
        chamado.setEquipe(equipe);
        chamado = chamadoRepository.save(chamado);

        // Arrange: Histórico cronológico
        HistoricoChamado historicoAbertura = new HistoricoChamado(
                chamado,
                atendente,
                AcaoHistorico.ABERTURA,
                null,
                StatusChamado.ABERTO,
                "Chamado registrado no balcão de TI."
        );
        historicoAbertura.setDataHora(LocalDateTime.of(2026, 12, 7, 10, 0));
        historicoChamadoRepository.save(historicoAbertura);

        HistoricoChamado historicoAssuncao = new HistoricoChamado(
                chamado,
                tecnico,
                AcaoHistorico.ASSUNCAO,
                StatusChamado.ABERTO,
                StatusChamado.EM_ATENDIMENTO,
                "Técnico assumiu o chamado."
        );
        historicoAssuncao.setDataHora(LocalDateTime.of(2026, 12, 7, 10, 15));
        historicoChamadoRepository.save(historicoAssuncao);

        // Arrange: Anexo e Notificação
        Anexo anexo = anexoRepository.save(
                new Anexo(chamado, solicitante, "foto-erro.png", "image/png", 102400L, "anexos/foto-erro-uuid.png")
        );
        Notificacao notificacao = notificacaoRepository.save(
                new Notificacao(chamado, solicitante, "Chamado CH-20261207-0001 alterado para EM_ATENDIMENTO.")
        );

        entityManager.flush();
        entityManager.clear();

        // Assert: UUIDs gerados automaticamente e herança JOINED consultável por UsuarioRepository
        assertThat(chamado.getId()).isNotNull();
        assertThat(categoria.getId()).isNotNull();
        assertThat(equipe.getId()).isNotNull();
        assertThat(admin.getId()).isNotNull();
        assertThat(anexo.getId()).isNotNull();
        assertThat(notificacao.getId()).isNotNull();

        Optional<Usuario> usuarioEncontrado = usuarioRepository.findByEmailIgnoreCaseOrMatriculaIgnoreCase(
                "maria.souza@uea.edu.br",
                "maria.souza@uea.edu.br"
        );
        assertThat(usuarioEncontrado).isPresent();
        assertThat(usuarioEncontrado.get()).isInstanceOf(Solicitante.class);
        assertThat(usuarioEncontrado.get().getPapel()).isEqualTo(Papel.SOLICITANTE);

        // Assert: Consulta completa do chamado por protocolo e com lock pessimista
        Chamado chamadoConsultado = chamadoRepository.findByProtocolo("CH-20261207-0001").orElseThrow();
        assertThat(chamadoConsultado.getTitulo()).isEqualTo("Computador não liga");
        assertThat(chamadoConsultado.getPrioridade()).isEqualTo(Prioridade.ALTA);
        assertThat(chamadoConsultado.getStatus()).isEqualTo(StatusChamado.ABERTO);
        assertThat(chamadoConsultado.getVersion()).isNotNull();
        assertThat(chamadoConsultado.getCategoria().getNome()).isEqualTo("Hardware");
        assertThat(chamadoConsultado.getEquipe().getNome()).isEqualTo("Suporte Nível 1");
        assertThat(chamadoConsultado.getSolicitante().getMatricula()).isEqualTo("SOL100");
        assertThat(chamadoConsultado.getTecnico().getEspecialidade()).isEqualTo("Estações de Trabalho");
        assertThat(chamadoConsultado.getAtendente().getMatricula()).isEqualTo("ATD100");

        assertThat(chamadoRepository.existsByCategoriaId(categoria.getId())).isTrue();
        assertThat(chamadoRepository.findByIdForUpdate(chamado.getId())).isPresent();

        // Assert: Enums persistidos literalmente como STRING no banco
        Object[] enumValues = (Object[]) entityManager
                .createNativeQuery("select status, prioridade from chamados where protocolo = :protocolo")
                .setParameter("protocolo", "CH-20261207-0001")
                .getSingleResult();
        assertThat(enumValues[0]).isEqualTo("ABERTO");
        assertThat(enumValues[1]).isEqualTo("ALTA");

        // Assert: Histórico retornado em ordem cronológica
        List<HistoricoChamado> historicos = historicoChamadoRepository.findByChamadoIdOrderByDataHoraAsc(chamado.getId());
        assertThat(historicos).hasSize(2);
        assertThat(historicos.get(0).getAcao()).isEqualTo(AcaoHistorico.ABERTURA);
        assertThat(historicos.get(0).getStatusAnterior()).isNull();
        assertThat(historicos.get(0).getStatusNovo()).isEqualTo(StatusChamado.ABERTO);
        assertThat(historicos.get(1).getAcao()).isEqualTo(AcaoHistorico.ASSUNCAO);
        assertThat(historicos.get(1).getStatusNovo()).isEqualTo(StatusChamado.EM_ATENDIMENTO);

        // Assert: Anexos e Notificações consultados e atualizados corretamente
        List<Anexo> anexos = anexoRepository.findByChamadoIdOrderByDataEnvioAsc(chamado.getId());
        assertThat(anexos).hasSize(1);
        assertThat(anexos.get(0).getNomeArquivo()).isEqualTo("foto-erro.png");

        Page<Notificacao> naoLidas = notificacaoRepository.findByDestinatarioIdAndLidaFalseOrderByDataEnvioDesc(
                solicitante.getId(),
                PageRequest.of(0, 20)
        );
        assertThat(naoLidas.getTotalElements()).isEqualTo(1);
        assertThat(naoLidas.getContent().get(0).isLida()).isFalse();

        int atualizadas = notificacaoRepository.marcarTodasComoLidasPorDestinatario(solicitante.getId());
        assertThat(atualizadas).isEqualTo(1);
        assertThat(notificacaoRepository.findByDestinatarioIdAndLidaFalseOrderByDataEnvioDesc(
                solicitante.getId(),
                PageRequest.of(0, 20)
        ).getTotalElements()).isZero();
    }
}
