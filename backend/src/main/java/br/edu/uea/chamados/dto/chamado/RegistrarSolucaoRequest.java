package br.edu.uea.chamados.dto.chamado;

import jakarta.validation.constraints.NotBlank;

public record RegistrarSolucaoRequest(
        String diagnostico,

        @NotBlank(message = "A descrição da solução é obrigatória.")
        String solucao
) {
}
