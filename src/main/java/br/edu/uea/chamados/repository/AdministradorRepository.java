package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.model.Administrador;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AdministradorRepository extends JpaRepository<Administrador, UUID> {
}
