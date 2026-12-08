package br.edu.uea.chamados.dto.admin;

import java.time.LocalDateTime;
import java.util.UUID;

public record EquipeResponse(
        UUID id,
        String nome,
        String setor,
        boolean ativa,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm
) {
}
