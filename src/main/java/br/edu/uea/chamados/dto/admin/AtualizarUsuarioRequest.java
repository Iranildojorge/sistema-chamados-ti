package br.edu.uea.chamados.dto.admin;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record AtualizarUsuarioRequest(
        @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres.")
        String nome,

        @Email(message = "E-mail inválido.")
        @Size(max = 150, message = "O e-mail deve ter no máximo 150 caracteres.")
        String email,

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
