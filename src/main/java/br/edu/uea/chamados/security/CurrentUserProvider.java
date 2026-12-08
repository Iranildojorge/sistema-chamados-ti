package br.edu.uea.chamados.security;

import br.edu.uea.chamados.domain.enums.Papel;

import java.util.UUID;

public interface CurrentUserProvider {

    UUID getCurrentUserId();

    Papel getCurrentUserRole();
}
