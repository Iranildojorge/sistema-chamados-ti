package br.edu.uea.chamados.controller;

import br.edu.uea.chamados.domain.model.Notificacao;
import br.edu.uea.chamados.dto.DtoMapper;
import br.edu.uea.chamados.dto.common.PageResponse;
import br.edu.uea.chamados.dto.notificacao.NotificacaoResponse;
import br.edu.uea.chamados.security.CurrentUserProvider;
import br.edu.uea.chamados.service.NotificacaoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/notificacoes")
@PreAuthorize("isAuthenticated()")
@Tag(name = "Notificações", description = "Notificações geradas automaticamente pelo padrão Observer a cada mudança de status")
@RequiredArgsConstructor
public class NotificacaoController {

    private final NotificacaoService notificacaoService;
    private final CurrentUserProvider currentUserProvider;

    @GetMapping
    @Operation(summary = "Listar notificações do usuário autenticado (US12)")
    public ResponseEntity<PageResponse<NotificacaoResponse>> listarMinhas(
            @Parameter(description = "Retornar apenas notificações não lidas") @RequestParam(defaultValue = "false") boolean apenasNaoLidas,
            @ParameterObject @PageableDefault(page = 0, size = 20) Pageable pageable
    ) {
        Page<Notificacao> page = notificacaoService.listarPorUsuario(
                currentUserProvider.getCurrentUserId(),
                apenasNaoLidas,
                pageable
        );
        return ResponseEntity.ok(PageResponse.from(page, DtoMapper::toNotificacao));
    }

    @PatchMapping("/{id}/lida")
    @Operation(summary = "Marcar notificação própria como lida")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Notificação marcada como lida"),
            @ApiResponse(responseCode = "403", description = "Notificação pertence a outro usuário"),
            @ApiResponse(responseCode = "404", description = "Notificação não encontrada")
    })
    public ResponseEntity<NotificacaoResponse> marcarComoLida(@PathVariable UUID id) {
        Notificacao notificacao = notificacaoService.marcarComoLida(id, currentUserProvider.getCurrentUserId());
        return ResponseEntity.ok(DtoMapper.toNotificacao(notificacao));
    }

    @PatchMapping("/marcar-todas-lidas")
    @Operation(summary = "Marcar todas as notificações não lidas do usuário autenticado como lidas")
    @ApiResponse(responseCode = "204", description = "Notificações atualizadas com sucesso")
    public ResponseEntity<Void> marcarTodasComoLidas() {
        notificacaoService.marcarTodasComoLidas(currentUserProvider.getCurrentUserId());
        return ResponseEntity.noContent().build();
    }
}
