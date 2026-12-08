package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.model.Categoria;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CategoriaRepository extends JpaRepository<Categoria, UUID> {

    @EntityGraph(attributePaths = {"equipeResponsavel"})
    Optional<Categoria> findWithEquipeById(UUID id);

    boolean existsByNomeIgnoreCase(String nome);

    boolean existsByNomeIgnoreCaseAndIdNot(String nome, UUID id);

    @EntityGraph(attributePaths = {"equipeResponsavel"})
    List<Categoria> findByAtivaTrueOrderByNomeAsc();

    @EntityGraph(attributePaths = {"equipeResponsavel"})
    List<Categoria> findAllByOrderByNomeAsc();
}
