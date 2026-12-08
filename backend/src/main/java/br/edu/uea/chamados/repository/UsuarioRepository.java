package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.model.Usuario;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

    Optional<Usuario> findByEmailIgnoreCase(String email);

    Optional<Usuario> findByMatriculaIgnoreCase(String matricula);

    Optional<Usuario> findByEmailIgnoreCaseOrMatriculaIgnoreCase(String email, String matricula);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByMatriculaIgnoreCase(String matricula);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, UUID id);

    boolean existsByMatriculaIgnoreCaseAndIdNot(String matricula, UUID id);

    Page<Usuario> findByPapel(Papel papel, Pageable pageable);

    Page<Usuario> findByAtivo(boolean ativo, Pageable pageable);
}
