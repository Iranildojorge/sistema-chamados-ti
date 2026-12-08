package br.edu.uea.chamados.event;

import br.edu.uea.chamados.domain.enums.AcaoHistorico;
import br.edu.uea.chamados.domain.enums.StatusChamado;

import java.time.LocalDateTime;
import java.util.UUID;

public record ChamadoStatusAlteradoEvent(
        UUID chamadoId,
        String protocolo,
        AcaoHistorico acao,
        StatusChamado statusAnterior,
        StatusChamado statusNovo,
        UUID autorId,
        UUID solicitanteId,
        UUID tecnicoAtualId,
        UUID tecnicoAnteriorId,
        UUID equipeId,
        boolean abertoPorAtendente,
        String observacao,
        LocalDateTime ocorridoEm
) {
}
