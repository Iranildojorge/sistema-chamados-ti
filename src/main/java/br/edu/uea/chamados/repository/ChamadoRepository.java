package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.model.Chamado;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ChamadoRepository extends JpaRepository<Chamado, UUID>, JpaSpecificationExecutor<Chamado> {

    @EntityGraph(attributePaths = {"solicitante", "tecnico", "atendente", "categoria", "equipe"})
    Optional<Chamado> findWithDetailsById(UUID id);

    @EntityGraph(attributePaths = {"solicitante", "tecnico", "atendente", "categoria", "equipe"})
    Optional<Chamado> findByProtocolo(String protocolo);

    boolean existsByProtocolo(String protocolo);

    boolean existsByCategoriaId(UUID categoriaId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Chamado c where c.id = :id")
    Optional<Chamado> findByIdForUpdate(@Param("id") UUID id);
}
