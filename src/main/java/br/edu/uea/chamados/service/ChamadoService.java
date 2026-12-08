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
import br.edu.uea.chamados.domain.model.Solicitante;
import br.edu.uea.chamados.domain.model.Tecnico;
import br.edu.uea.chamados.event.ChamadoStatusAlteradoEvent;
import br.edu.uea.chamados.exception.BusinessConflictException;
import br.edu.uea.chamados.exception.BusinessValidationException;
import br.edu.uea.chamados.exception.ForbiddenOperationException;
import br.edu.uea.chamados.exception.ResourceNotFoundException;
import br.edu.uea.chamados.repository.AtendenteRepository;
import br.edu.uea.chamados.repository.CategoriaRepository;
import br.edu.uea.chamados.repository.ChamadoRepository;
import br.edu.uea.chamados.repository.EquipeRepository;
import br.edu.uea.chamados.repository.HistoricoChamadoRepository;
import br.edu.uea.chamados.repository.SolicitanteRepository;
import br.edu.uea.chamados.repository.TecnicoRepository;
import br.edu.uea.chamados.repository.spec.ChamadoSpecification;
import lombok.RequiredArgsConstructor;
import org.hibernate.Hibernate;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChamadoService {

    private final ChamadoRepository chamadoRepository;
    private final SolicitanteRepository solicitanteRepository;
    private final TecnicoRepository tecnicoRepository;
    private final AtendenteRepository atendenteRepository;
    private final CategoriaRepository categoriaRepository;
    private final EquipeRepository equipeRepository;
    private final HistoricoChamadoRepository historicoChamadoRepository;
    private final ProtocoloGeneratorService protocoloGeneratorService;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public Chamado abrirComoSolicitante(
            UUID solicitanteId,
            String titulo,
            String descricao,
            String equipamento,
            String setor,
            UUID categoriaId,
            Prioridade prioridade
    ) {
        validarCamposAbertura(titulo, descricao, setor, categoriaId, prioridade);

        Solicitante solicitante = solicitanteRepository.findById(solicitanteId)
                .orElseThrow(() -> new ResourceNotFoundException("Solicitante não encontrado."));
        if (!solicitante.isAtivo()) {
            throw new ForbiddenOperationException("Solicitante inativo não pode abrir chamados.");
        }

        Categoria categoria = obterCategoriaAtiva(categoriaId);
        Equipe equipePadrao = (categoria.getEquipeResponsavel() != null && categoria.getEquipeResponsavel().isAtiva())
                ? categoria.getEquipeResponsavel()
                : null;

        Chamado chamado = construirNovoChamado(titulo, descricao, equipamento, setor, prioridade, solicitante, null, categoria, equipePadrao);
        chamado = chamadoRepository.saveAndFlush(chamado);

        publicarEvento(
                chamado,
                AcaoHistorico.ABERTURA,
                null,
                StatusChamado.ABERTO,
                solicitante.getId(),
                null,
                false,
                "Chamado aberto pelo solicitante."
        );
        return chamado;
    }

    @Transactional
    public Chamado abrirComoAtendente(
            UUID atendenteId,
            UUID solicitanteId,
            String matriculaSolicitante,
            String titulo,
            String descricao,
            String equipamento,
            String setor,
            UUID categoriaId,
            Prioridade prioridade
    ) {
        validarCamposAbertura(titulo, descricao, setor, categoriaId, prioridade);

        Atendente atendente = atendenteRepository.findById(atendenteId)
                .orElseThrow(() -> new ResourceNotFoundException("Atendente não encontrado."));
        if (!atendente.isAtivo()) {
            throw new ForbiddenOperationException("Atendente inativo não pode registrar chamados.");
        }

        Solicitante solicitante = localizarSolicitante(solicitanteId, matriculaSolicitante);
        if (!solicitante.isAtivo()) {
            throw new BusinessConflictException("Não é possível abrir chamado para um solicitante desativado.");
        }

        Categoria categoria = obterCategoriaAtiva(categoriaId);
        Equipe equipePadrao = (categoria.getEquipeResponsavel() != null && categoria.getEquipeResponsavel().isAtiva())
                ? categoria.getEquipeResponsavel()
                : null;

        Chamado chamado = construirNovoChamado(titulo, descricao, equipamento, setor, prioridade, solicitante, atendente, categoria, equipePadrao);
        chamado = chamadoRepository.saveAndFlush(chamado);

        publicarEvento(
                chamado,
                AcaoHistorico.ABERTURA,
                null,
                StatusChamado.ABERTO,
                atendente.getId(),
                null,
                true,
                "Chamado registrado pelo atendente %s em nome de %s."
                        .formatted(atendente.getNome(), solicitante.getNome())
        );
        return chamado;
    }

    @Transactional
    public Chamado atualizarDadosEnquantoAberto(
            UUID chamadoId,
            UUID atendenteId,
            String titulo,
            String descricao,
            String equipamento,
            String setor,
            UUID categoriaId,
            Prioridade prioridade
    ) {
        Chamado chamado = buscarChamadoOuFalhar(chamadoId);
        Atendente atendente = atendenteRepository.findById(atendenteId)
                .orElseThrow(() -> new ResourceNotFoundException("Atendente não encontrado."));

        if (chamado.getStatus() != StatusChamado.ABERTO) {
            throw new BusinessConflictException(
                    "Alteração bloqueada: o chamado está em status %s. Solicite ajuste ao técnico responsável."
                            .formatted(chamado.getStatus())
            );
        }

        List<String> alteracoes = new ArrayList<>();
        if (titulo != null && !titulo.isBlank()) {
            chamado.setTitulo(titulo.trim());
            alteracoes.add("título");
        }
        if (descricao != null && !descricao.isBlank()) {
            chamado.setDescricao(descricao.trim());
            alteracoes.add("descrição");
        }
        if (equipamento != null) {
            chamado.setEquipamento(equipamento.isBlank() ? null : equipamento.trim());
            alteracoes.add("equipamento");
        }
        if (setor != null && !setor.isBlank()) {
            chamado.setSetor(setor.trim());
            alteracoes.add("setor");
        }
        if (categoriaId != null) {
            Categoria categoria = obterCategoriaAtiva(categoriaId);
            chamado.setCategoria(categoria);
            alteracoes.add("categoria");
        }
        if (prioridade != null) {
            chamado.setPrioridade(prioridade);
            alteracoes.add("prioridade");
        }
        if (chamado.getAtendente() == null) {
            chamado.setAtendente(atendente);
        }

        chamado = chamadoRepository.saveAndFlush(chamado);
        String obs = alteracoes.isEmpty()
                ? "Dados complementados pelo atendente."
                : "Campos atualizados pelo atendente: " + String.join(", ", alteracoes) + ".";

        publicarEvento(
                chamado,
                AcaoHistorico.ATUALIZACAO_DADOS,
                StatusChamado.ABERTO,
                StatusChamado.ABERTO,
                atendente.getId(),
                null,
                false,
                obs
        );
        return chamado;
    }

    @Transactional
    public Chamado classificarEEncaminhar(
            UUID chamadoId,
            UUID atendenteId,
            UUID categoriaId,
            Prioridade prioridade,
            UUID equipeId,
            String observacao
    ) {
        if (categoriaId == null || prioridade == null) {
            throw new BusinessValidationException("Categoria e prioridade são obrigatórias para encaminhamento.");
        }

        Chamado chamado = buscarChamadoOuFalhar(chamadoId);
        Atendente atendente = atendenteRepository.findById(atendenteId)
                .orElseThrow(() -> new ResourceNotFoundException("Atendente não encontrado."));

        if (chamado.getStatus() != StatusChamado.ABERTO) {
            throw new BusinessConflictException(
                    "Encaminhamento não permitido após início do atendimento (status atual: %s)."
                            .formatted(chamado.getStatus())
            );
        }

        Categoria categoria = obterCategoriaAtiva(categoriaId);
        Equipe equipeDestino;
        if (equipeId != null) {
            equipeDestino = equipeRepository.findById(equipeId)
                    .orElseThrow(() -> new ResourceNotFoundException("Equipe de destino não encontrada."));
        } else {
            equipeDestino = categoria.getEquipeResponsavel();
        }

        if (equipeDestino == null) {
            throw new BusinessConflictException(
                    "Categoria sem equipe vinculada. Solicite ao administrador configurar a equipe responsável ou informe uma equipe de destino."
            );
        }
        if (!equipeDestino.isAtiva()) {
            throw new BusinessConflictException("Não é possível encaminhar chamado para uma equipe desativada.");
        }

        chamado.setCategoria(categoria);
        chamado.setPrioridade(prioridade);
        chamado.setEquipe(equipeDestino);
        if (chamado.getAtendente() == null) {
            chamado.setAtendente(atendente);
        }
        chamado = chamadoRepository.saveAndFlush(chamado);

        String obs = (observacao != null && !observacao.isBlank())
                ? "Encaminhado para equipe %s (prioridade %s). %s"
                        .formatted(equipeDestino.getNome(), prioridade, observacao.trim())
                : "Classificado na categoria %s (prioridade %s) e encaminhado para equipe %s."
                        .formatted(categoria.getNome(), prioridade, equipeDestino.getNome());

        publicarEvento(
                chamado,
                AcaoHistorico.ENCAMINHAMENTO,
                StatusChamado.ABERTO,
                StatusChamado.ABERTO,
                atendente.getId(),
                null,
                false,
                obs
        );
        return chamado;
    }

    @Transactional(readOnly = true)
    public Page<Chamado> listarFila(
            Prioridade prioridade,
            UUID categoriaId,
            String setor,
            UUID equipeId,
            Pageable pageable
    ) {
        Specification<Chamado> spec = ChamadoSpecification.filaTecnica(prioridade, categoriaId, setor, equipeId);
        Pageable unsorted = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.unsorted());
        return chamadoRepository.findAll(spec, unsorted);
    }

    @Transactional
    public Chamado assumirChamado(UUID chamadoId, UUID tecnicoId) {
        Chamado chamado = chamadoRepository.findByIdForUpdate(chamadoId)
                .orElseThrow(() -> new ResourceNotFoundException("Chamado não encontrado."));

        Tecnico tecnico = tecnicoRepository.findById(tecnicoId)
                .orElseThrow(() -> new ResourceNotFoundException("Técnico não encontrado."));
        if (!tecnico.isAtivo()) {
            throw new ForbiddenOperationException("Técnico inativo não pode assumir chamados.");
        }

        if (chamado.getTecnico() != null) {
            throw new BusinessConflictException(
                    "Chamado já assumido pelo técnico %s.".formatted(chamado.getTecnico().getNome())
            );
        }

        if (chamado.getStatus() != StatusChamado.ABERTO && chamado.getStatus() != StatusChamado.REABERTO) {
            throw new BusinessConflictException(
                    "Somente chamados ABERTOS ou REABERTOS sem responsável podem ser assumidos (status atual: %s)."
                            .formatted(chamado.getStatus())
            );
        }

        StatusChamado statusAnterior = chamado.getStatus();
        chamado.setTecnico(tecnico);
        if (chamado.getEquipe() == null) {
            chamado.setEquipe(tecnico.getEquipe());
        }
        chamado.setStatus(StatusChamado.EM_ATENDIMENTO);
        chamado = chamadoRepository.saveAndFlush(chamado);
        inicializarAssociacoes(chamado);

        publicarEvento(
                chamado,
                AcaoHistorico.ASSUNCAO,
                statusAnterior,
                StatusChamado.EM_ATENDIMENTO,
                tecnico.getId(),
                null,
                false,
                "Chamado assumido pelo técnico %s.".formatted(tecnico.getNome())
        );
        return chamado;
    }

    @Transactional
    public Chamado registrarSolucao(UUID chamadoId, UUID tecnicoId, String diagnostico, String solucao) {
        if (solucao == null || solucao.isBlank()) {
            throw new BusinessValidationException("A descrição da solução é obrigatória antes de enviar para confirmação.");
        }

        Chamado chamado = buscarChamadoOuFalhar(chamadoId);
        Tecnico tecnico = tecnicoRepository.findById(tecnicoId)
                .orElseThrow(() -> new ResourceNotFoundException("Técnico não encontrado."));

        if (chamado.getStatus() != StatusChamado.EM_ATENDIMENTO) {
            throw new BusinessConflictException(
                    "Solução só pode ser registrada para chamados EM_ATENDIMENTO (status atual: %s)."
                            .formatted(chamado.getStatus())
            );
        }

        if (chamado.getTecnico() == null || !chamado.getTecnico().getId().equals(tecnico.getId())) {
            throw new ForbiddenOperationException("Apenas o técnico responsável pode registrar a solução deste chamado.");
        }

        chamado.setDiagnostico(diagnostico != null && !diagnostico.isBlank() ? diagnostico.trim() : null);
        chamado.setSolucao(solucao.trim());
        chamado.setStatus(StatusChamado.AGUARDANDO_CONFIRMACAO);
        chamado = chamadoRepository.saveAndFlush(chamado);

        String obs = (chamado.getDiagnostico() != null)
                ? "Diagnóstico: %s | Solução: %s".formatted(chamado.getDiagnostico(), chamado.getSolucao())
                : "Solução: %s".formatted(chamado.getSolucao());

        publicarEvento(
                chamado,
                AcaoHistorico.REGISTRO_SOLUCAO,
                StatusChamado.EM_ATENDIMENTO,
                StatusChamado.AGUARDANDO_CONFIRMACAO,
                tecnico.getId(),
                null,
                false,
                obs
        );
        return chamado;
    }

    @Transactional
    public Chamado confirmarResolucao(UUID chamadoId, UUID solicitanteId, String observacao) {
        Chamado chamado = buscarChamadoOuFalhar(chamadoId);

        if (!chamado.getSolicitante().getId().equals(solicitanteId)) {
            throw new ForbiddenOperationException("Apenas o solicitante dono do chamado pode confirmar a resolução.");
        }
        if (chamado.getStatus() != StatusChamado.AGUARDANDO_CONFIRMACAO) {
            throw new BusinessConflictException(
                    "A confirmação só está disponível quando o chamado está AGUARDANDO_CONFIRMACAO (status atual: %s)."
                            .formatted(chamado.getStatus())
            );
        }

        chamado.setStatus(StatusChamado.CONCLUIDO);
        chamado.setDataEncerramento(LocalDateTime.now());
        chamado = chamadoRepository.saveAndFlush(chamado);

        String obs = (observacao != null && !observacao.isBlank())
                ? "Resolução confirmada pelo solicitante: " + observacao.trim()
                : "Resolução confirmada pelo solicitante.";

        publicarEvento(
                chamado,
                AcaoHistorico.CONFIRMACAO_RESOLUCAO,
                StatusChamado.AGUARDANDO_CONFIRMACAO,
                StatusChamado.CONCLUIDO,
                solicitanteId,
                null,
                false,
                obs
        );
        return chamado;
    }

    @Transactional
    public Chamado reabrirChamado(UUID chamadoId, UUID solicitanteId, String motivo) {
        if (motivo == null || motivo.isBlank()) {
            throw new BusinessValidationException("É obrigatório informar o motivo para reabrir o chamado.");
        }

        Chamado chamado = buscarChamadoOuFalhar(chamadoId);

        if (!chamado.getSolicitante().getId().equals(solicitanteId)) {
            throw new ForbiddenOperationException("Apenas o solicitante dono do chamado pode reabri-lo.");
        }
        if (chamado.getStatus() != StatusChamado.AGUARDANDO_CONFIRMACAO) {
            throw new BusinessConflictException(
                    "A reabertura só está disponível quando o chamado está AGUARDANDO_CONFIRMACAO (status atual: %s)."
                            .formatted(chamado.getStatus())
            );
        }

        UUID tecnicoAnteriorId = chamado.getTecnico() != null ? chamado.getTecnico().getId() : null;
        chamado.setTecnico(null);
        chamado.setStatus(StatusChamado.REABERTO);
        chamado = chamadoRepository.saveAndFlush(chamado);

        publicarEvento(
                chamado,
                AcaoHistorico.REABERTURA,
                StatusChamado.AGUARDANDO_CONFIRMACAO,
                StatusChamado.REABERTO,
                solicitanteId,
                tecnicoAnteriorId,
                false,
                "Problema não resolvido. Motivo: " + motivo.trim()
        );
        return chamado;
    }

    @Transactional(readOnly = true)
    public Chamado buscarPorId(UUID chamadoId, UUID usuarioAutenticadoId, Papel papel) {
        Chamado chamado = buscarChamadoOuFalhar(chamadoId);
        validarAcessoLeitura(chamado, usuarioAutenticadoId, papel);
        return chamado;
    }

    @Transactional(readOnly = true)
    public Chamado buscarPorProtocolo(String protocolo, UUID usuarioAutenticadoId, Papel papel) {
        Chamado chamado = chamadoRepository.findByProtocolo(protocolo)
                .orElseThrow(() -> new ResourceNotFoundException("Chamado não encontrado para o protocolo informado."));
        validarAcessoLeitura(chamado, usuarioAutenticadoId, papel);
        return chamado;
    }

    @Transactional(readOnly = true)
    public List<HistoricoChamado> listarHistorico(UUID chamadoId, UUID usuarioAutenticadoId, Papel papel) {
        Chamado chamado = buscarChamadoOuFalhar(chamadoId);
        validarAcessoLeitura(chamado, usuarioAutenticadoId, papel);
        return historicoChamadoRepository.findByChamadoIdOrderByDataHoraAsc(chamado.getId());
    }

    @Transactional(readOnly = true)
    public Page<Chamado> consultarComFiltros(
            UUID usuarioAutenticadoId,
            Papel papel,
            StatusChamado status,
            Prioridade prioridade,
            String setor,
            UUID categoriaId,
            UUID tecnicoId,
            UUID equipeId,
            LocalDateTime dataInicio,
            LocalDateTime dataFim,
            String protocolo,
            String termo,
            Pageable pageable
    ) {
        if (dataInicio != null && dataFim != null && dataInicio.isAfter(dataFim)) {
            throw new BusinessValidationException("A data inicial não pode ser posterior à data final.");
        }

        UUID solicitanteEscopoId = (papel == Papel.SOLICITANTE) ? usuarioAutenticadoId : null;

        Specification<Chamado> spec = ChamadoSpecification.comFiltros(
                solicitanteEscopoId,
                status,
                prioridade,
                setor,
                categoriaId,
                tecnicoId,
                equipeId,
                dataInicio,
                dataFim,
                protocolo,
                termo
        );

        return chamadoRepository.findAll(spec, pageable);
    }

    private void validarCamposAbertura(
            String titulo,
            String descricao,
            String setor,
            UUID categoriaId,
            Prioridade prioridade
    ) {
        if (titulo == null || titulo.isBlank()) {
            throw new BusinessValidationException("O título do chamado é obrigatório.");
        }
        if (descricao == null || descricao.isBlank()) {
            throw new BusinessValidationException("A descrição do problema é obrigatória.");
        }
        if (setor == null || setor.isBlank()) {
            throw new BusinessValidationException("O setor/local do solicitante é obrigatório.");
        }
        if (categoriaId == null) {
            throw new BusinessValidationException("A categoria do chamado é obrigatória.");
        }
        if (prioridade == null) {
            throw new BusinessValidationException("A prioridade do chamado é obrigatória.");
        }
    }

    private Solicitante localizarSolicitante(UUID solicitanteId, String matriculaSolicitante) {
        if (solicitanteId != null) {
            return solicitanteRepository.findById(solicitanteId)
                    .orElseThrow(() -> new ResourceNotFoundException("Solicitante não encontrado."));
        }
        if (matriculaSolicitante != null && !matriculaSolicitante.isBlank()) {
            return solicitanteRepository.findByMatriculaIgnoreCase(matriculaSolicitante.trim())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Solicitante não encontrado para a matrícula informada."
                    ));
        }
        throw new BusinessValidationException("Informe o identificador ou a matrícula do solicitante.");
    }

    private Categoria obterCategoriaAtiva(UUID categoriaId) {
        Categoria categoria = categoriaRepository.findById(categoriaId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada."));
        if (!categoria.isAtiva()) {
            throw new BusinessConflictException("A categoria informada está desativada e não pode ser utilizada em novos registros.");
        }
        return categoria;
    }

    private Chamado construirNovoChamado(
            String titulo,
            String descricao,
            String equipamento,
            String setor,
            Prioridade prioridade,
            Solicitante solicitante,
            Atendente atendente,
            Categoria categoria,
            Equipe equipe
    ) {
        Chamado chamado = new Chamado();
        chamado.setProtocolo(protocoloGeneratorService.gerarProtocoloUnico());
        chamado.setTitulo(titulo.trim());
        chamado.setDescricao(descricao.trim());
        chamado.setEquipamento(equipamento != null && !equipamento.isBlank() ? equipamento.trim() : null);
        chamado.setSetor(setor.trim());
        chamado.setPrioridade(prioridade);
        chamado.setStatus(StatusChamado.ABERTO);
        chamado.setDataAbertura(LocalDateTime.now());
        chamado.setSolicitante(solicitante);
        chamado.setAtendente(atendente);
        chamado.setCategoria(categoria);
        chamado.setEquipe(equipe);
        return chamado;
    }

    private Chamado buscarChamadoOuFalhar(UUID chamadoId) {
        return chamadoRepository.findWithDetailsById(chamadoId)
                .orElseThrow(() -> new ResourceNotFoundException("Chamado não encontrado."));
    }

    private void inicializarAssociacoes(Chamado chamado) {
        Hibernate.initialize(chamado.getSolicitante());
        Hibernate.initialize(chamado.getCategoria());
        if (chamado.getTecnico() != null) {
            Hibernate.initialize(chamado.getTecnico());
        }
        if (chamado.getAtendente() != null) {
            Hibernate.initialize(chamado.getAtendente());
        }
        if (chamado.getEquipe() != null) {
            Hibernate.initialize(chamado.getEquipe());
        }
    }

    private void validarAcessoLeitura(Chamado chamado, UUID usuarioAutenticadoId, Papel papel) {
        if (papel == Papel.SOLICITANTE && !chamado.getSolicitante().getId().equals(usuarioAutenticadoId)) {
            throw new ForbiddenOperationException("Você não possui permissão para consultar este chamado.");
        }
    }

    private void publicarEvento(
            Chamado chamado,
            AcaoHistorico acao,
            StatusChamado statusAnterior,
            StatusChamado statusNovo,
            UUID autorId,
            UUID tecnicoAnteriorId,
            boolean abertoPorAtendente,
            String observacao
    ) {
        eventPublisher.publishEvent(new ChamadoStatusAlteradoEvent(
                chamado.getId(),
                chamado.getProtocolo(),
                acao,
                statusAnterior,
                statusNovo,
                autorId,
                chamado.getSolicitante().getId(),
                chamado.getTecnico() != null ? chamado.getTecnico().getId() : null,
                tecnicoAnteriorId,
                chamado.getEquipe() != null ? chamado.getEquipe().getId() : null,
                abertoPorAtendente,
                observacao,
                LocalDateTime.now()
        ));
    }
}
