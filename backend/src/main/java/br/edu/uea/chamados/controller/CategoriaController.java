package br.edu.uea.chamados.controller;

import br.edu.uea.chamados.domain.model.Categoria;
import br.edu.uea.chamados.dto.DtoMapper;
import br.edu.uea.chamados.dto.admin.CategoriaRequest;
import br.edu.uea.chamados.dto.admin.CategoriaResponse;
import br.edu.uea.chamados.service.CategoriaService;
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
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/api/categorias")
@Tag(name = "Categorias", description = "Gestão de categorias de chamados com proteção contra exclusão em uso (H11)")
@RequiredArgsConstructor
public class CategoriaController {

    private final CategoriaService categoriaService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Criar categoria (H11 — ADMIN)")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Categoria criada"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_ADMIN"),
            @ApiResponse(responseCode = "409", description = "Nome de categoria já cadastrado")
    })
    public ResponseEntity<CategoriaResponse> criar(@Valid @RequestBody CategoriaRequest request) {
        Categoria categoria = categoriaService.criar(request.nome(), request.equipeResponsavelId());
        return ResponseEntity.status(HttpStatus.CREATED).body(DtoMapper.toCategoria(categoria));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Listar categorias")
    public ResponseEntity<List<CategoriaResponse>> listar(
            @Parameter(description = "Listar apenas categorias ativas") @RequestParam(defaultValue = "false") boolean apenasAtivas
    ) {
        List<CategoriaResponse> categorias = categoriaService.listar(apenasAtivas).stream()
                .map(DtoMapper::toCategoria)
                .toList();
        return ResponseEntity.ok(categorias);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Consultar categoria por ID")
    public ResponseEntity<CategoriaResponse> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(DtoMapper.toCategoria(categoriaService.buscarPorId(id)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualizar categoria (H11 — ADMIN)")
    public ResponseEntity<CategoriaResponse> atualizar(
            @PathVariable UUID id,
            @Valid @RequestBody CategoriaRequest request
    ) {
        Categoria atualizada = categoriaService.atualizar(id, request.nome(), request.equipeResponsavelId());
        return ResponseEntity.ok(DtoMapper.toCategoria(atualizada));
    }

    @PatchMapping("/{id}/desativar")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Desativar categoria preservando histórico (H11 — ADMIN)")
    public ResponseEntity<CategoriaResponse> desativar(@PathVariable UUID id) {
        return ResponseEntity.ok(DtoMapper.toCategoria(categoriaService.desativar(id)));
    }

    @PatchMapping("/{id}/ativar")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Reativar categoria (H11 — ADMIN)")
    public ResponseEntity<CategoriaResponse> ativar(@PathVariable UUID id) {
        return ResponseEntity.ok(DtoMapper.toCategoria(categoriaService.ativar(id)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Excluir categoria sem chamados vinculados (H11 — ADMIN)",
            description = "Retorna 409 Conflict caso existam chamados vinculados, orientando a desativação.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Categoria excluída"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_ADMIN"),
            @ApiResponse(responseCode = "404", description = "Categoria não encontrada"),
            @ApiResponse(responseCode = "409", description = "Categoria vinculada a chamados existentes — utilize desativação")
    })
    public ResponseEntity<Void> excluir(@PathVariable UUID id) {
        categoriaService.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
