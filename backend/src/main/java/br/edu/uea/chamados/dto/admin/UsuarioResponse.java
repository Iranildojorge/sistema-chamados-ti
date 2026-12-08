package br.edu.uea.chamados.dto.admin;

import br.edu.uea.chamados.domain.enums.Papel;

import java.time.LocalDateTime;
import java.util.UUID;

public record UsuarioResponse(
        UUID id,
        String nome,
        String matricula,
        String email,
        Papel papel,
        boolean ativo,
        String setor,
        String contato,
        String especialidade,
        UUID equipeId,
        String equipeNome,
        String ramal,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm
) {
}
