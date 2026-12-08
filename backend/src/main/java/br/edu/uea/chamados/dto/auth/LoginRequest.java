package br.edu.uea.chamados.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "Informe o e-mail ou a matrícula.")
        String login,

        @NotBlank(message = "A senha é obrigatória.")
        String senha
) {
}
