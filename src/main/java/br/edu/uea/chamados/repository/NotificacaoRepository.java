package br.edu.uea.chamados.repository;

import br.edu.uea.chamados.domain.model.Notificacao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface NotificacaoRepository extends JpaRepository<Notificacao, UUID> {

    @EntityGraph(attributePaths = {"chamado", "destinatario"})
    Optional<Notificacao> findWithDetailsById(UUID id);

    @EntityGraph(attributePaths = {"chamado"})
    Page<Notificacao> findByDestinatarioIdOrderByDataEnvioDesc(UUID destinatarioId, Pageable pageable);

    @EntityGraph(attributePaths = {"chamado"})
    Page<Notificacao> findByDestinatarioIdAndLidaFalseOrderByDataEnvioDesc(UUID destinatarioId, Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Notificacao n set n.lida = true where n.destinatario.id = :destinatarioId and n.lida = false")
    int marcarTodasComoLidasPorDestinatario(@Param("destinatarioId") UUID destinatarioId);
}
