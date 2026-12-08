package br.edu.uea.chamados.dto.chamado;

import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.domain.enums.StatusChamado;

import java.time.LocalDateTime;
import java.util.UUID;

public record ChamadoDetalheResponse(
        UUID id,
        String protocolo,
        String titulo,
        String descricao,
        String equipamento,
        String setor,
        Prioridade prioridade,
        StatusChamado status,
        LocalDateTime dataAbertura,
        LocalDateTime dataEncerramento,
        String diagnostico,
        String solucao,
        UUID solicitanteId,
        String solicitanteNome,
        UUID tecnicoId,
        String tecnicoNome,
        UUID atendenteId,
        String atendenteNome,
        UUID categoriaId,
        String categoriaNome,
        UUID equipeId,
        String equipeNome
) {
}
