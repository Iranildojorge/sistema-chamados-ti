package br.edu.uea.chamados.dto.notificacao;

import java.time.LocalDateTime;
import java.util.UUID;

public record NotificacaoResponse(
        UUID id,
        UUID chamadoId,
        String protocolo,
        String mensagem,
        LocalDateTime dataEnvio,
        boolean lida
) {
}
