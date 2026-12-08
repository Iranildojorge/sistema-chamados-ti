package br.edu.uea.chamados.security;

import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.exception.UnauthorizedException;
import org.springframework.context.annotation.Primary;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component("securityContextHelper")
@Primary
public class SecurityContextHelper implements CurrentUserProvider {

    @Override
    public UUID getCurrentUserId() {
        Authentication auth = obterAutenticacaoValida();
        Object principal = auth.getPrincipal();

        if (principal instanceof Jwt jwt) {
            String uid = jwt.getClaimAsString("uid");
            if (uid == null || uid.isBlank()) {
                throw new UnauthorizedException("Token JWT sem identificador de usuário.");
            }
            return UUID.fromString(uid);
        }
        if (principal instanceof AuthenticatedUser user) {
            return user.getId();
        }
        throw new UnauthorizedException("Usuário não autenticado.");
    }

    @Override
    public Papel getCurrentUserRole() {
        Authentication auth = obterAutenticacaoValida();
        Object principal = auth.getPrincipal();

        if (principal instanceof Jwt jwt) {
            String role = jwt.getClaimAsString("role");
            if (role == null || role.isBlank()) {
                throw new UnauthorizedException("Token JWT sem papel definido.");
            }
            return Papel.valueOf(role);
        }
        if (principal instanceof AuthenticatedUser user) {
            return user.getPapel();
        }
        throw new UnauthorizedException("Usuário não autenticado.");
    }

    private Authentication obterAutenticacaoValida() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new UnauthorizedException("Autenticação obrigatória.");
        }
        return auth;
    }
}
