package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.model.Solicitante;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface SolicitanteRepository extends JpaRepository<Solicitante, UUID> {

    Optional<Solicitante> findByMatriculaIgnoreCase(String matricula);

    Page<Solicitante> findByNomeContainingIgnoreCaseOrMatriculaContainingIgnoreCase(
            String nome,
            String matricula,
            Pageable pageable
    );
}
