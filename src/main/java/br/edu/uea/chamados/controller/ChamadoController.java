package br.edu.uea.chamados.controller;

import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.domain.enums.StatusChamado;
import br.edu.uea.chamados.domain.model.Chamado;
import br.edu.uea.chamados.dto.DtoMapper;
import br.edu.uea.chamados.dto.chamado.AbrirChamadoAtendenteRequest;
import br.edu.uea.chamados.dto.chamado.AbrirChamadoRequest;
import br.edu.uea.chamados.dto.chamado.AtualizarChamadoRequest;
import br.edu.uea.chamados.dto.chamado.ChamadoDetalheResponse;
import br.edu.uea.chamados.dto.chamado.ChamadoResumoResponse;
import br.edu.uea.chamados.dto.chamado.ConfirmarResolucaoRequest;
import br.edu.uea.chamados.dto.chamado.EncaminharChamadoRequest;
import br.edu.uea.chamados.dto.chamado.HistoricoChamadoResponse;
import br.edu.uea.chamados.dto.chamado.ReabrirChamadoRequest;
import br.edu.uea.chamados.dto.chamado.RegistrarSolucaoRequest;
import br.edu.uea.chamados.dto.common.PageResponse;
import br.edu.uea.chamados.security.CurrentUserProvider;
import br.edu.uea.chamados.service.ChamadoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/chamados")
@Tag(name = "Chamados", description = "Abertura, fila priorizada, assunção, solução, confirmação/reabertura e busca dinâmica")
@RequiredArgsConstructor
public class ChamadoController {

    private final ChamadoService chamadoService;
    private final CurrentUserProvider currentUserProvider;

    @PostMapping
    @PreAuthorize("hasRole('SOLICITANTE')")
    @Operation(summary = "Abrir chamado (H1 — SOLICITANTE)",
            description = "Abre chamado com protocolo único, status ABERTO, grava histórico e notifica a equipe via Observer.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Chamado aberto com sucesso"),
            @ApiResponse(responseCode = "400", description = "Campos obrigatórios ausentes ou inválidos"),
            @ApiResponse(responseCode = "401", description = "Não autenticado"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_SOLICITANTE"),
            @ApiResponse(responseCode = "409", description = "Categoria desativada")
    })
    public ResponseEntity<ChamadoDetalheResponse> abrirComoSolicitante(
            @Valid @RequestBody AbrirChamadoRequest request
    ) {
        Chamado chamado = chamadoService.abrirComoSolicitante(
                currentUserProvider.getCurrentUserId(),
                request.titulo(),
                request.descricao(),
                request.equipamento(),
                request.setor(),
                request.categoriaId(),
                request.prioridade()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(DtoMapper.toDetalhe(chamado));
    }

    @PostMapping("/atendente")
    @PreAuthorize("hasRole('ATENDENTE')")
    @Operation(summary = "Abrir chamado em nome de solicitante (H7 — ATENDENTE)",
            description = "Registra solicitação de balcão/telefone localizando o solicitante por ID ou matrícula.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Chamado cadastrado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_ATENDENTE"),
            @ApiResponse(responseCode = "404", description = "Solicitante ou categoria não encontrado"),
            @ApiResponse(responseCode = "409", description = "Categoria ou solicitante desativado")
    })
    public ResponseEntity<ChamadoDetalheResponse> abrirComoAtendente(
            @Valid @RequestBody AbrirChamadoAtendenteRequest request
    ) {
        Chamado chamado = chamadoService.abrirComoAtendente(
                currentUserProvider.getCurrentUserId(),
                request.solicitanteId(),
                request.matriculaSolicitante(),
                request.titulo(),
                request.descricao(),
                request.equipamento(),
                request.setor(),
                request.categoriaId(),
                request.prioridade()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(DtoMapper.toDetalhe(chamado));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SOLICITANTE','TECNICO','ATENDENTE','ADMIN')")
    @Operation(summary = "Listar chamados com filtros dinâmicos e paginação (H2 / US11)",
            description = "Combina filtros via JPA Specification com paginação no banco (page=0, size=20). SOLICITANTE visualiza apenas os próprios chamados.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Página de chamados retornada"),
            @ApiResponse(responseCode = "400", description = "Período inválido (dataInicio > dataFim)"),
            @ApiResponse(responseCode = "401", description = "Não autenticado")
    })
    public ResponseEntity<PageResponse<ChamadoResumoResponse>> listarComFiltros(
            @Parameter(description = "Filtrar por status do chamado") @RequestParam(required = false) StatusChamado status,
            @Parameter(description = "Filtrar por prioridade (BAIXA, MEDIA, ALTA)") @RequestParam(required = false) Prioridade prioridade,
            @Parameter(description = "Filtrar por setor (contém, case-insensitive)") @RequestParam(required = false) String setor,
            @Parameter(description = "Filtrar por UUID da categoria") @RequestParam(required = false) UUID categoriaId,
            @Parameter(description = "Filtrar por UUID do técnico responsável") @RequestParam(required = false) UUID tecnicoId,
            @Parameter(description = "Filtrar por UUID da equipe") @RequestParam(required = false) UUID equipeId,
            @Parameter(description = "Início do período de abertura (ISO-8601, ex.: 2026-12-01T00:00:00)") @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dataInicio,
            @Parameter(description = "Fim do período de abertura (ISO-8601)") @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dataFim,
            @Parameter(description = "Filtrar por protocolo exato") @RequestParam(required = false) String protocolo,
            @Parameter(description = "Busca textual em título ou descrição") @RequestParam(required = false) String termo,
            @ParameterObject @PageableDefault(page = 0, size = 20, sort = "dataAbertura", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<Chamado> page = chamadoService.consultarComFiltros(
                currentUserProvider.getCurrentUserId(),
                currentUserProvider.getCurrentUserRole(),
                status,
                prioridade,
                setor,
                categoriaId,
                tecnicoId,
                equipeId,
                dataInicio,
                dataFim,
                protocolo,
                termo,
                pageable
        );
        return ResponseEntity.ok(PageResponse.from(page, DtoMapper::toResumo));
    }

    @GetMapping("/fila")
    @PreAuthorize("hasAnyRole('TECNICO','ATENDENTE','ADMIN')")
    @Operation(summary = "Visualizar fila de atendimento (H4 — TECNICO/ATENDENTE/ADMIN)",
            description = "Lista chamados ABERTOS e REABERTOS sem técnico responsável, ordenados por ALTA > MEDIA > BAIXA e dataAbertura crescente.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Fila retornada com sucesso"),
            @ApiResponse(responseCode = "403", description = "SOLICITANTE não possui acesso à fila")
    })
    public ResponseEntity<PageResponse<ChamadoResumoResponse>> listarFila(
            @Parameter(description = "Filtrar fila por prioridade") @RequestParam(required = false) Prioridade prioridade,
            @Parameter(description = "Filtrar fila por categoria") @RequestParam(required = false) UUID categoriaId,
            @Parameter(description = "Filtrar fila por setor") @RequestParam(required = false) String setor,
            @Parameter(description = "Filtrar fila por equipe") @RequestParam(required = false) UUID equipeId,
            @ParameterObject @PageableDefault(page = 0, size = 20) Pageable pageable
    ) {
        Page<Chamado> page = chamadoService.listarFila(prioridade, categoriaId, setor, equipeId, pageable);
        return ResponseEntity.ok(PageResponse.from(page, DtoMapper::toResumo));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SOLICITANTE','TECNICO','ATENDENTE','ADMIN')")
    @Operation(summary = "Detalhar chamado por ID (H2)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Chamado encontrado"),
            @ApiResponse(responseCode = "403", description = "Solicitante tentando acessar chamado de outro usuário"),
            @ApiResponse(responseCode = "404", description = "Chamado não encontrado")
    })
    public ResponseEntity<ChamadoDetalheResponse> detalhar(@PathVariable UUID id) {
        Chamado chamado = chamadoService.buscarPorId(
                id,
                currentUserProvider.getCurrentUserId(),
                currentUserProvider.getCurrentUserRole()
        );
        return ResponseEntity.ok(DtoMapper.toDetalhe(chamado));
    }

    @GetMapping("/protocolo/{protocolo}")
    @PreAuthorize("hasAnyRole('SOLICITANTE','TECNICO','ATENDENTE','ADMIN')")
    @Operation(summary = "Consultar chamado por protocolo (H2)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Chamado encontrado"),
            @ApiResponse(responseCode = "403", description = "Acesso negado"),
            @ApiResponse(responseCode = "404", description = "Protocolo não encontrado")
    })
    public ResponseEntity<ChamadoDetalheResponse> detalharPorProtocolo(@PathVariable String protocolo) {
        Chamado chamado = chamadoService.buscarPorProtocolo(
                protocolo,
                currentUserProvider.getCurrentUserId(),
                currentUserProvider.getCurrentUserRole()
        );
        return ResponseEntity.ok(DtoMapper.toDetalhe(chamado));
    }

    @GetMapping("/{id}/historico")
    @PreAuthorize("hasAnyRole('SOLICITANTE','TECNICO','ATENDENTE','ADMIN')")
    @Operation(summary = "Consultar histórico cronológico do chamado (H2)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Histórico retornado em ordem cronológica"),
            @ApiResponse(responseCode = "403", description = "Acesso negado"),
            @ApiResponse(responseCode = "404", description = "Chamado não encontrado")
    })
    public ResponseEntity<List<HistoricoChamadoResponse>> listarHistorico(@PathVariable UUID id) {
        List<HistoricoChamadoResponse> historico = chamadoService.listarHistorico(
                        id,
                        currentUserProvider.getCurrentUserId(),
                        currentUserProvider.getCurrentUserRole()
                ).stream()
                .map(DtoMapper::toHistorico)
                .toList();
        return ResponseEntity.ok(historico);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ATENDENTE')")
    @Operation(summary = "Atualizar dados do chamado enquanto ABERTO (H9 — ATENDENTE)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Dados atualizados e registrados no histórico"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_ATENDENTE"),
            @ApiResponse(responseCode = "404", description = "Chamado não encontrado"),
            @ApiResponse(responseCode = "409", description = "Chamado já iniciou atendimento (status != ABERTO)")
    })
    public ResponseEntity<ChamadoDetalheResponse> atualizarEnquantoAberto(
            @PathVariable UUID id,
            @Valid @RequestBody AtualizarChamadoRequest request
    ) {
        Chamado chamado = chamadoService.atualizarDadosEnquantoAberto(
                id,
                currentUserProvider.getCurrentUserId(),
                request.titulo(),
                request.descricao(),
                request.equipamento(),
                request.setor(),
                request.categoriaId(),
                request.prioridade()
        );
        return ResponseEntity.ok(DtoMapper.toDetalhe(chamado));
    }

    @PatchMapping("/{id}/encaminhar")
    @PreAuthorize("hasRole('ATENDENTE')")
    @Operation(summary = "Classificar e encaminhar chamado para equipe (H8 — ATENDENTE)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Chamado classificado e encaminhado"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_ATENDENTE"),
            @ApiResponse(responseCode = "409", description = "Status != ABERTO ou categoria sem equipe vinculada")
    })
    public ResponseEntity<ChamadoDetalheResponse> classificarEEncaminhar(
            @PathVariable UUID id,
            @Valid @RequestBody EncaminharChamadoRequest request
    ) {
        Chamado chamado = chamadoService.classificarEEncaminhar(
                id,
                currentUserProvider.getCurrentUserId(),
                request.categoriaId(),
                request.prioridade(),
                request.equipeId(),
                request.observacao()
        );
        return ResponseEntity.ok(DtoMapper.toDetalhe(chamado));
    }

    @PatchMapping("/{id}/assumir")
    @PreAuthorize("hasRole('TECNICO')")
    @Operation(summary = "Assumir chamado disponível da fila (H5 — TECNICO)",
            description = "Altera status para EM_ATENDIMENTO com lock pessimista impedindo dupla atribuição.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Chamado assumido com sucesso"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_TECNICO"),
            @ApiResponse(responseCode = "404", description = "Chamado não encontrado"),
            @ApiResponse(responseCode = "409", description = "Chamado já assumido por outro técnico ou status inválido")
    })
    public ResponseEntity<ChamadoDetalheResponse> assumir(@PathVariable UUID id) {
        Chamado chamado = chamadoService.assumirChamado(id, currentUserProvider.getCurrentUserId());
        return ResponseEntity.ok(DtoMapper.toDetalhe(chamado));
    }

    @PatchMapping("/{id}/solucao")
    @PreAuthorize("hasRole('TECNICO')")
    @Operation(summary = "Registrar diagnóstico e solução (H6 — TECNICO responsável)",
            description = "Exige descrição da solução e altera status para AGUARDANDO_CONFIRMACAO.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Solução registrada e enviada para confirmação"),
            @ApiResponse(responseCode = "400", description = "Solução obrigatória não preenchida"),
            @ApiResponse(responseCode = "403", description = "Apenas o técnico responsável pode registrar solução"),
            @ApiResponse(responseCode = "409", description = "Chamado não está em EM_ATENDIMENTO")
    })
    public ResponseEntity<ChamadoDetalheResponse> registrarSolucao(
            @PathVariable UUID id,
            @Valid @RequestBody RegistrarSolucaoRequest request
    ) {
        Chamado chamado = chamadoService.registrarSolucao(
                id,
                currentUserProvider.getCurrentUserId(),
                request.diagnostico(),
                request.solucao()
        );
        return ResponseEntity.ok(DtoMapper.toDetalhe(chamado));
    }

    @PatchMapping("/{id}/confirmar")
    @PreAuthorize("hasRole('SOLICITANTE')")
    @Operation(summary = "Confirmar resolução do chamado (H3 — SOLICITANTE dono)",
            description = "Altera status para CONCLUIDO e registra data/hora de encerramento.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Chamado concluído com sucesso"),
            @ApiResponse(responseCode = "403", description = "Apenas o solicitante dono pode confirmar"),
            @ApiResponse(responseCode = "409", description = "Chamado não está AGUARDANDO_CONFIRMACAO")
    })
    public ResponseEntity<ChamadoDetalheResponse> confirmarResolucao(
            @PathVariable UUID id,
            @RequestBody(required = false) ConfirmarResolucaoRequest request
    ) {
        String observacao = request != null ? request.observacao() : null;
        Chamado chamado = chamadoService.confirmarResolucao(
                id,
                currentUserProvider.getCurrentUserId(),
                observacao
        );
        return ResponseEntity.ok(DtoMapper.toDetalhe(chamado));
    }

    @PatchMapping("/{id}/reabrir")
    @PreAuthorize("hasRole('SOLICITANTE')")
    @Operation(summary = "Reabrir chamado com motivo (H3 — SOLICITANTE dono)",
            description = "Altera status para REABERTO, desvincula o técnico atual e devolve o chamado à fila.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Chamado reaberto e devolvido à fila"),
            @ApiResponse(responseCode = "400", description = "Motivo obrigatório ausente"),
            @ApiResponse(responseCode = "403", description = "Apenas o solicitante dono pode reabrir"),
            @ApiResponse(responseCode = "409", description = "Chamado não está AGUARDANDO_CONFIRMACAO")
    })
    public ResponseEntity<ChamadoDetalheResponse> reabrir(
            @PathVariable UUID id,
            @Valid @RequestBody ReabrirChamadoRequest request
    ) {
        Chamado chamado = chamadoService.reabrirChamado(
                id,
                currentUserProvider.getCurrentUserId(),
                request.motivo()
        );
        return ResponseEntity.ok(DtoMapper.toDetalhe(chamado));
    }
}
