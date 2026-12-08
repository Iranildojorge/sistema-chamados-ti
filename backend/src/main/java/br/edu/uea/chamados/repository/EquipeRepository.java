package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.model.Equipe;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface EquipeRepository extends JpaRepository<Equipe, UUID> {

    boolean existsByNomeIgnoreCase(String nome);

    boolean existsByNomeIgnoreCaseAndIdNot(String nome, UUID id);

    List<Equipe> findByAtivaTrueOrderByNomeAsc();

    List<Equipe> findAllByOrderByNomeAsc();
}
