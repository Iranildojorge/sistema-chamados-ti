package br.edu.uea.chamados.repository.spec;

import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.domain.enums.StatusChamado;
import br.edu.uea.chamados.domain.model.Chamado;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public final class ChamadoSpecification {

    private ChamadoSpecification() {
    }

    public static Specification<Chamado> comFiltros(
            UUID solicitanteEscopoId,
            StatusChamado status,
            Prioridade prioridade,
            String setor,
            UUID categoriaId,
            UUID tecnicoId,
            UUID equipeId,
            LocalDateTime dataInicio,
            LocalDateTime dataFim,
            String protocolo,
            String termo
    ) {
        return (root, query, cb) -> {
            if (isDataQuery(query)) {
                fetchManyToOneAssociations(root);
            }

            List<Predicate> predicates = new ArrayList<>();
            if (solicitanteEscopoId != null) {
                predicates.add(cb.equal(root.get("solicitante").get("id"), solicitanteEscopoId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (prioridade != null) {
                predicates.add(cb.equal(root.get("prioridade"), prioridade));
            }
            if (setor != null && !setor.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("setor")), "%" + setor.trim().toLowerCase() + "%"));
            }
            if (categoriaId != null) {
                predicates.add(cb.equal(root.get("categoria").get("id"), categoriaId));
            }
            if (tecnicoId != null) {
                predicates.add(cb.equal(root.get("tecnico").get("id"), tecnicoId));
            }
            if (equipeId != null) {
                predicates.add(cb.equal(root.get("equipe").get("id"), equipeId));
            }
            if (dataInicio != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("dataAbertura"), dataInicio));
            }
            if (dataFim != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("dataAbertura"), dataFim));
            }
            if (protocolo != null && !protocolo.isBlank()) {
                predicates.add(cb.equal(cb.upper(root.get("protocolo")), protocolo.trim().toUpperCase()));
            }
            if (termo != null && !termo.isBlank()) {
                String pattern = "%" + termo.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("titulo")), pattern),
                        cb.like(cb.lower(root.get("descricao")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    public static Specification<Chamado> filaTecnica(
            Prioridade prioridade,
            UUID categoriaId,
            String setor,
            UUID equipeId
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(root.get("status").in(StatusChamado.ABERTO, StatusChamado.REABERTO));
            predicates.add(cb.isNull(root.get("tecnico")));

            if (prioridade != null) {
                predicates.add(cb.equal(root.get("prioridade"), prioridade));
            }
            if (categoriaId != null) {
                predicates.add(cb.equal(root.get("categoria").get("id"), categoriaId));
            }
            if (setor != null && !setor.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("setor")), "%" + setor.trim().toLowerCase() + "%"));
            }
            if (equipeId != null) {
                predicates.add(cb.equal(root.get("equipe").get("id"), equipeId));
            }

            if (isDataQuery(query)) {
                fetchManyToOneAssociations(root);
                Expression<Object> prioridadePeso = cb.selectCase()
                        .when(cb.equal(root.get("prioridade"), Prioridade.ALTA), 1)
                        .when(cb.equal(root.get("prioridade"), Prioridade.MEDIA), 2)
                        .otherwise(3);
                query.orderBy(cb.asc(prioridadePeso), cb.asc(root.get("dataAbertura")));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private static boolean isDataQuery(jakarta.persistence.criteria.CriteriaQuery<?> query) {
        return query != null
                && Long.class != query.getResultType()
                && long.class != query.getResultType();
    }

    private static void fetchManyToOneAssociations(Root<Chamado> root) {
        root.fetch("solicitante", JoinType.LEFT);
        root.fetch("categoria", JoinType.LEFT);
        root.fetch("tecnico", JoinType.LEFT);
        root.fetch("atendente", JoinType.LEFT);
        root.fetch("equipe", JoinType.LEFT);
    }
}
