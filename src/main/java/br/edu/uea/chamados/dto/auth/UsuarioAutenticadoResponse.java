package br.edu.uea.chamados.dto.auth;

import br.edu.uea.chamados.domain.enums.Papel;

import java.util.UUID;

public record UsuarioAutenticadoResponse(
        UUID id,
        String nome,
        String matricula,
        String email,
        Papel papel,
        boolean ativo
) {
}
