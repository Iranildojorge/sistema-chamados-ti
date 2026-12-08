package br.edu.uea.chamados.controller;

import br.edu.uea.chamados.domain.model.Equipe;
import br.edu.uea.chamados.dto.DtoMapper;
import br.edu.uea.chamados.dto.admin.AtualizarStatusRequest;
import br.edu.uea.chamados.dto.admin.EquipeRequest;
import br.edu.uea.chamados.dto.admin.EquipeResponse;
import br.edu.uea.chamados.service.EquipeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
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

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/equipes")
@Tag(name = "Equipes", description = "Gestão de equipes de atendimento técnico (H10)")
@RequiredArgsConstructor
public class EquipeController {

    private final EquipeService equipeService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Criar equipe (H10 — ADMIN)")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Equipe criada"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_ADMIN"),
            @ApiResponse(responseCode = "409", description = "Nome de equipe duplicado")
    })
    public ResponseEntity<EquipeResponse> criar(@Valid @RequestBody EquipeRequest request) {
        Equipe equipe = equipeService.criar(request.nome(), request.setor());
        return ResponseEntity.status(HttpStatus.CREATED).body(DtoMapper.toEquipe(equipe));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Listar equipes")
    public ResponseEntity<List<EquipeResponse>> listar(
            @Parameter(description = "Listar somente equipes ativas") @RequestParam(defaultValue = "false") boolean apenasAtivas
    ) {
        List<EquipeResponse> equipes = equipeService.listar(apenasAtivas).stream()
                .map(DtoMapper::toEquipe)
                .toList();
        return ResponseEntity.ok(equipes);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Consultar equipe por ID")
    public ResponseEntity<EquipeResponse> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(DtoMapper.toEquipe(equipeService.buscarPorId(id)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualizar equipe (H10 — ADMIN)")
    public ResponseEntity<EquipeResponse> atualizar(
            @PathVariable UUID id,
            @Valid @RequestBody EquipeRequest request
    ) {
        Equipe atualizada = equipeService.atualizar(id, request.nome(), request.setor());
        return ResponseEntity.ok(DtoMapper.toEquipe(atualizada));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Ativar ou desativar equipe (H10 — ADMIN)")
    public ResponseEntity<EquipeResponse> alterarStatus(
            @PathVariable UUID id,
            @Valid @RequestBody AtualizarStatusRequest request
    ) {
        Equipe atualizada = equipeService.alterarStatus(id, request.ativo());
        return ResponseEntity.ok(DtoMapper.toEquipe(atualizada));
    }
}
