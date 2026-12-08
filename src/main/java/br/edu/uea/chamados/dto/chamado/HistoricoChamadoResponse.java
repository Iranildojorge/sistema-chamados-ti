package br.edu.uea.chamados.dto.chamado;

import br.edu.uea.chamados.domain.enums.AcaoHistorico;
import br.edu.uea.chamados.domain.enums.StatusChamado;

import java.time.LocalDateTime;
import java.util.UUID;

public record HistoricoChamadoResponse(
        UUID id,
        UUID chamadoId,
        UUID autorId,
        String autorNome,
        LocalDateTime dataHora,
        AcaoHistorico acao,
        StatusChamado statusAnterior,
        StatusChamado statusNovo,
        String observacao
) {
}
