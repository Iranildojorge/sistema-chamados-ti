package br.edu.uea.chamados.dto.anexo;

import java.time.LocalDateTime;
import java.util.UUID;

public record AnexoResponse(
        UUID id,
        UUID chamadoId,
        UUID enviadoPorId,
        String enviadoPorNome,
        String nomeArquivo,
        String tipoConteudo,
        Long tamanhoBytes,
        LocalDateTime dataEnvio
) {
}
