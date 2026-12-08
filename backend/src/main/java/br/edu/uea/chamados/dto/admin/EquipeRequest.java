package br.edu.uea.chamados.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EquipeRequest(
        @NotBlank(message = "O nome da equipe é obrigatório.")
        @Size(max = 100, message = "O nome da equipe deve ter no máximo 100 caracteres.")
        String nome,

        @NotBlank(message = "O setor da equipe é obrigatório.")
        @Size(max = 100, message = "O setor da equipe deve ter no máximo 100 caracteres.")
        String setor
) {
}
