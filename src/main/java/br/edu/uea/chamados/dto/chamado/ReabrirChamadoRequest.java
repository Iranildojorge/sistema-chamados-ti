package br.edu.uea.chamados.dto.chamado;

import jakarta.validation.constraints.NotBlank;

public record ReabrirChamadoRequest(
        @NotBlank(message = "O motivo da reabertura é obrigatório.")
        String motivo
) {
}
