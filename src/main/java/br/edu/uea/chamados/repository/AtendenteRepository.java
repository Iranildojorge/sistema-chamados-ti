package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.model.Atendente;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AtendenteRepository extends JpaRepository<Atendente, UUID> {

    List<Atendente> findByAtivoTrue();
}
