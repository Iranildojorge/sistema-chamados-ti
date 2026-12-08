package br.edu.uea.chamados.security;

import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.model.Usuario;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Getter
public class AuthenticatedUser implements UserDetails {

    private final UUID id;
    private final String nome;
    private final String matricula;
    private final String email;
    private final String senhaHash;
    private final Papel papel;
    private final boolean ativo;

    public AuthenticatedUser(Usuario usuario) {
        this.id = usuario.getId();
        this.nome = usuario.getNome();
        this.matricula = usuario.getMatricula();
        this.email = usuario.getEmail();
        this.senhaHash = usuario.getSenhaHash();
        this.papel = usuario.getPapel();
        this.ativo = usuario.isAtivo();
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + papel.name()));
    }

    @Override
    public String getPassword() {
        return senhaHash;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isEnabled() {
        return ativo;
    }
}
