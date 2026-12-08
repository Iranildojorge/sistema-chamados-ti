package br.edu.uea.chamados.security;

import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.exception.UnauthorizedException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.UUID;

/**
 * Fallback usado na Fase 3 antes da ativação do SecurityContextHelper baseado em JWT (Fase 4).
 */
@Component
@ConditionalOnMissingBean(name = "securityContextHelper")
public class FallbackCurrentUserProvider implements CurrentUserProvider {

    public static final String HEADER_USER_ID = "X-User-Id";
    public static final String HEADER_USER_ROLE = "X-User-Role";

    @Override
    public UUID getCurrentUserId() {
        HttpServletRequest request = currentRequest();
        String rawId = request.getHeader(HEADER_USER_ID);
        if (rawId == null || rawId.isBlank()) {
            throw new UnauthorizedException("Usuário não autenticado.");
        }
        try {
            return UUID.fromString(rawId.trim());
        } catch (IllegalArgumentException ex) {
            throw new UnauthorizedException("Identificador de usuário inválido.");
        }
    }

    @Override
    public Papel getCurrentUserRole() {
        HttpServletRequest request = currentRequest();
        String rawRole = request.getHeader(HEADER_USER_ROLE);
        if (rawRole == null || rawRole.isBlank()) {
            throw new UnauthorizedException("Papel do usuário não informado.");
        }
        try {
            return Papel.valueOf(rawRole.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new UnauthorizedException("Papel de usuário inválido.");
        }
    }

    private HttpServletRequest currentRequest() {
        ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attrs == null) {
            throw new UnauthorizedException("Contexto de requisição indisponível.");
        }
        return attrs.getRequest();
    }
}
