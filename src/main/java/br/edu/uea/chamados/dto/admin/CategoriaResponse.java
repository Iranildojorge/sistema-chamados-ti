package br.edu.uea.chamados.dto.admin;

import java.time.LocalDateTime;
import java.util.UUID;

public record CategoriaResponse(
        UUID id,
        String nome,
        boolean ativa,
        UUID equipeResponsavelId,
        String equipeResponsavelNome,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm
) {
}
