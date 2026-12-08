package br.edu.uea.chamados.dto.admin;

import br.edu.uea.chamados.domain.enums.Papel;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record CriarUsuarioRequest(
        @NotBlank(message = "O nome é obrigatório.")
        @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres.")
        String nome,

        @NotBlank(message = "A matrícula é obrigatória.")
        @Size(max = 40, message = "A matrícula deve ter no máximo 40 caracteres.")
        String matricula,

        @NotBlank(message = "O e-mail é obrigatório.")
        @Email(message = "E-mail inválido.")
        @Size(max = 150, message = "O e-mail deve ter no máximo 150 caracteres.")
        String email,

        @NotBlank(message = "A senha é obrigatória.")
        @Size(min = 6, max = 100, message = "A senha deve ter entre 6 e 100 caracteres.")
        String senha,

        @NotNull(message = "O papel é obrigatório.")
        Papel papel,

        @Size(max = 100, message = "O setor deve ter no máximo 100 caracteres.")
        String setor,

        @Size(max = 60, message = "O contato deve ter no máximo 60 caracteres.")
        String contato,

        @Size(max = 120, message = "A especialidade deve ter no máximo 120 caracteres.")
        String especialidade,

        UUID equipeId,

        @Size(max = 30, message = "O ramal deve ter no máximo 30 caracteres.")
        String ramal
) {
}
