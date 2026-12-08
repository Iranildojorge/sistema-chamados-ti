package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.enums.AcaoHistorico;
import br.edu.uea.chamados.domain.model.HistoricoChamado;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface HistoricoChamadoRepository extends JpaRepository<HistoricoChamado, UUID> {

    @EntityGraph(attributePaths = {"autor", "chamado"})
    List<HistoricoChamado> findByChamadoIdOrderByDataHoraAsc(UUID chamadoId);

    long countByChamadoIdInAndAcao(Collection<UUID> chamadoIds, AcaoHistorico acao);

    @Query("select count(distinct h.chamado.id) from HistoricoChamado h where h.chamado.id in :chamadoIds and h.acao = :acao")
    long countDistinctChamadosByChamadoIdInAndAcao(@Param("chamadoIds") Collection<UUID> chamadoIds, @Param("acao") AcaoHistorico acao);
}
