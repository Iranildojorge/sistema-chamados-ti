package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.model.Anexo;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AnexoRepository extends JpaRepository<Anexo, UUID> {

    @EntityGraph(attributePaths = {"enviadoPor", "chamado"})
    List<Anexo> findByChamadoIdOrderByDataEnvioAsc(UUID chamadoId);

    Optional<Anexo> findByIdAndChamadoId(UUID id, UUID chamadoId);
}
