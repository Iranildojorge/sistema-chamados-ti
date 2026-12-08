package br.edu.uea.chamados.dto.chamado;

import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.domain.enums.StatusChamado;

import java.time.LocalDateTime;
import java.util.UUID;

public record ChamadoResumoResponse(
        UUID id,
        String protocolo,
        String titulo,
        String setor,
        Prioridade prioridade,
        StatusChamado status,
        LocalDateTime dataAbertura,
        UUID solicitanteId,
        String solicitanteNome,
        UUID tecnicoId,
        String tecnicoNome,
        UUID categoriaId,
        String categoriaNome,
        UUID equipeId,
        String equipeNome
) {
}
