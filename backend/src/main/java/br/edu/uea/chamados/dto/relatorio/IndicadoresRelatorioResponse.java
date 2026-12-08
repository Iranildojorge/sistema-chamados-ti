package br.edu.uea.chamados.dto.relatorio;

import java.util.Map;

public record IndicadoresRelatorioResponse(
        long totalChamados,
        long concluidos,
        long pendentes,
        long totalReaberturas,
        double taxaReaberturaPercentual,
        double tempoMedioAtendimentoMinutos,
        Map<String, Long> porStatus,
        Map<String, Long> porPrioridade,
        Map<String, Long> porCategoria,
        Map<String, Long> porEquipe
) {
}
