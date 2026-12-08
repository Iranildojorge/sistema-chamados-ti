package br.edu.uea.chamados.controller;

import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.model.Usuario;
import br.edu.uea.chamados.dto.DtoMapper;
import br.edu.uea.chamados.dto.admin.AtualizarStatusRequest;
import br.edu.uea.chamados.dto.admin.AtualizarUsuarioRequest;
import br.edu.uea.chamados.dto.admin.CriarUsuarioRequest;
import br.edu.uea.chamados.dto.admin.UsuarioResponse;
import br.edu.uea.chamados.dto.common.PageResponse;
import br.edu.uea.chamados.security.CurrentUserProvider;
import br.edu.uea.chamados.service.UsuarioService;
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
import org.springframework.data.web.PageableDefault;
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

import java.util.UUID;

@RestController
@RequestMapping("/api/usuarios")
@Tag(name = "Usuários", description = "Gestão administrativa de usuários (SOLICITANTE, TECNICO, ATENDENTE, ADMIN)")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService usuarioService;
    private final CurrentUserProvider currentUserProvider;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cadastrar usuário (H10 — ADMIN)")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Usuário cadastrado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_ADMIN"),
            @ApiResponse(responseCode = "409", description = "Matrícula ou e-mail já em uso")
    })
    public ResponseEntity<UsuarioResponse> criar(@Valid @RequestBody CriarUsuarioRequest request) {
        Usuario usuario = usuarioService.criar(
                request.nome(),
                request.matricula(),
                request.email(),
                request.senha(),
                request.papel(),
                request.setor(),
                request.contato(),
                request.especialidade(),
                request.equipeId(),
                request.ramal()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(DtoMapper.toUsuario(usuario));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','ATENDENTE')")
    @Operation(summary = "Listar usuários (H10 — ADMIN; H7 — ATENDENTE limitado a solicitantes)")
    public ResponseEntity<PageResponse<UsuarioResponse>> listar(
            @Parameter(description = "Filtrar por papel (uso ADMIN)") @RequestParam(required = false) Papel papel,
            @Parameter(description = "Buscar solicitante por nome ou matrícula (uso ATENDENTE)") @RequestParam(required = false) String termo,
            @Parameter(description = "Filtrar por status ativo/inativo") @RequestParam(required = false) Boolean ativo,
            @ParameterObject @PageableDefault(page = 0, size = 20) Pageable pageable
    ) {
        Page<? extends Usuario> page = usuarioService.listar(
                papel,
                termo,
                ativo,
                currentUserProvider.getCurrentUserRole(),
                pageable
        );
        return ResponseEntity.ok(PageResponse.from(page, DtoMapper::toUsuario));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Consultar usuário por ID (ADMIN)")
    public ResponseEntity<UsuarioResponse> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(DtoMapper.toUsuario(usuarioService.buscarPorId(id)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualizar dados do usuário (H10 — ADMIN)")
    public ResponseEntity<UsuarioResponse> atualizar(
            @PathVariable UUID id,
            @Valid @RequestBody AtualizarUsuarioRequest request
    ) {
        Usuario atualizado = usuarioService.atualizar(
                id,
                request.nome(),
                request.email(),
                request.setor(),
                request.contato(),
                request.especialidade(),
                request.equipeId(),
                request.ramal()
        );
        return ResponseEntity.ok(DtoMapper.toUsuario(atualizado));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Ativar ou desativar usuário (H10 — ADMIN)")
    public ResponseEntity<UsuarioResponse> alterarStatus(
            @PathVariable UUID id,
            @Valid @RequestBody AtualizarStatusRequest request
    ) {
        Usuario atualizado = usuarioService.alterarStatus(id, request.ativo());
        return ResponseEntity.ok(DtoMapper.toUsuario(atualizado));
    }
}
