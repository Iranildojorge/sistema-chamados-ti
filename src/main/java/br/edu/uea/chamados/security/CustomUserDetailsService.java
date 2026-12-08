package br.edu.uea.chamados.security;

import br.edu.uea.chamados.domain.model.Usuario;
import br.edu.uea.chamados.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UsuarioRepository usuarioRepository;

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String login) throws UsernameNotFoundException {
        String normalized = login != null ? login.trim() : "";
        Usuario usuario = usuarioRepository.findByEmailIgnoreCaseOrMatriculaIgnoreCase(normalized, normalized)
                .orElseThrow(() -> new UsernameNotFoundException("Usuário não encontrado."));
        return new AuthenticatedUser(usuario);
    }
}
