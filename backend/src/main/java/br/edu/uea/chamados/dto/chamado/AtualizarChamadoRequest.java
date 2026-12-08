package br.edu.uea.chamados.dto.chamado;

import br.edu.uea.chamados.domain.enums.Prioridade;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record AtualizarChamadoRequest(
        @Size(max = 150, message = "O título deve ter no máximo 150 caracteres.")
        String titulo,

        String descricao,

        @Size(max = 120, message = "O equipamento deve ter no máximo 120 caracteres.")
        String equipamento,

        @Size(max = 100, message = "O setor deve ter no máximo 100 caracteres.")
        String setor,

        UUID categoriaId,

        Prioridade prioridade
) {
}
