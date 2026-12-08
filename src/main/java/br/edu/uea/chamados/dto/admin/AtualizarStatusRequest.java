package br.edu.uea.chamados.dto.admin;

import jakarta.validation.constraints.NotNull;

public record AtualizarStatusRequest(
        @NotNull(message = "O indicador ativo é obrigatório.")
        Boolean ativo
) {
}
