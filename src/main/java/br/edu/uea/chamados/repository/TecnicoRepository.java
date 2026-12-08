package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.model.Tecnico;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TecnicoRepository extends JpaRepository<Tecnico, UUID> {

    List<Tecnico> findByEquipeIdAndAtivoTrue(UUID equipeId);

    List<Tecnico> findByAtivoTrue();
}
