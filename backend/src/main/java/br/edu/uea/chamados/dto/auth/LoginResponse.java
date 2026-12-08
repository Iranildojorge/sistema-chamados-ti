package br.edu.uea.chamados.dto.auth;

import br.edu.uea.chamados.domain.enums.Papel;

import java.util.UUID;

public record LoginResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        UUID usuarioId,
        String nome,
        String email,
        String matricula,
        Papel papel
) {
}
