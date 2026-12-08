package br.edu.uea.chamados.dto.chamado;

import br.edu.uea.chamados.domain.enums.Prioridade;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record EncaminharChamadoRequest(
        @NotNull(message = "A categoria é obrigatória.")
        UUID categoriaId,

        @NotNull(message = "A prioridade é obrigatória.")
        Prioridade prioridade,

        UUID equipeId,

        String observacao
) {
}
