package br.edu.uea.chamados.dto.chamado;

import br.edu.uea.chamados.domain.enums.Prioridade;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record AbrirChamadoAtendenteRequest(
        UUID solicitanteId,

        @Size(max = 40, message = "A matrícula deve ter no máximo 40 caracteres.")
        String matriculaSolicitante,

        @NotBlank(message = "O título é obrigatório.")
        @Size(max = 150, message = "O título deve ter no máximo 150 caracteres.")
        String titulo,

        @NotBlank(message = "A descrição é obrigatória.")
        String descricao,

        @Size(max = 120, message = "O equipamento deve ter no máximo 120 caracteres.")
        String equipamento,

        @NotBlank(message = "O setor é obrigatório.")
        @Size(max = 100, message = "O setor deve ter no máximo 100 caracteres.")
        String setor,

        @NotNull(message = "A categoria é obrigatória.")
        UUID categoriaId,

        @NotNull(message = "A prioridade é obrigatória.")
        Prioridade prioridade
) {
}
