package br.edu.uea.chamados.service;

import br.edu.uea.chamados.domain.model.Usuario;
import br.edu.uea.chamados.dto.auth.LoginRequest;
import br.edu.uea.chamados.dto.auth.LoginResponse;
import br.edu.uea.chamados.dto.auth.UsuarioAutenticadoResponse;
import br.edu.uea.chamados.exception.ResourceNotFoundException;
import br.edu.uea.chamados.exception.UnauthorizedException;
import br.edu.uea.chamados.repository.UsuarioRepository;
import br.edu.uea.chamados.security.AuthenticatedUser;
import br.edu.uea.chamados.security.JwtTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtTokenService jwtTokenService;
    private final UsuarioRepository usuarioRepository;

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.login().trim(), request.senha())
            );
            AuthenticatedUser user = (AuthenticatedUser) authentication.getPrincipal();
            String token = jwtTokenService.gerarToken(user);

            return new LoginResponse(
                    token,
                    "Bearer",
                    jwtTokenService.getExpirationSeconds(),
                    user.getId(),
                    user.getNome(),
                    user.getEmail(),
                    user.getMatricula(),
                    user.getPapel()
            );
        } catch (DisabledException ex) {
            throw new UnauthorizedException("Usuário desativado. Contate o administrador.");
        } catch (AuthenticationException ex) {
            throw new UnauthorizedException("Credenciais inválidas.");
        }
    }

    @Transactional(readOnly = true)
    public UsuarioAutenticadoResponse obterPerfilAtual(UUID usuarioId) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário autenticado não encontrado."));
        return new UsuarioAutenticadoResponse(
                usuario.getId(),
                usuario.getNome(),
                usuario.getMatricula(),
                usuario.getEmail(),
                usuario.getPapel(),
                usuario.isAtivo()
        );
    }
}
