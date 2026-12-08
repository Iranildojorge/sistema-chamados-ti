package br.edu.uea.chamados.service;

import br.edu.uea.chamados.domain.enums.AcaoHistorico;
import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.domain.enums.StatusChamado;
import br.edu.uea.chamados.domain.model.Chamado;
import br.edu.uea.chamados.exception.BusinessValidationException;
import br.edu.uea.chamados.repository.ChamadoRepository;
import br.edu.uea.chamados.repository.HistoricoChamadoRepository;
import br.edu.uea.chamados.repository.spec.ChamadoSpecification;
import lombok.RequiredArgsConstructor;
import org.openpdf.text.Document;
import org.openpdf.text.Font;
import org.openpdf.text.FontFactory;
import org.openpdf.text.PageSize;
import org.openpdf.text.Paragraph;
import org.openpdf.text.Phrase;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;
import org.openpdf.text.pdf.PdfWriter;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RelatorioService {

    private static final DateTimeFormatter DATE_TIME_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final ChamadoRepository chamadoRepository;
    private final HistoricoChamadoRepository historicoChamadoRepository;

    public record IndicadoresResult(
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

    @Transactional(readOnly = true)
    public IndicadoresResult gerarIndicadores(
            LocalDateTime dataInicio,
            LocalDateTime dataFim,
            UUID categoriaId,
            Prioridade prioridade,
            String setor,
            UUID equipeId
    ) {
        List<Chamado> chamados = buscarChamadosFiltrados(dataInicio, dataFim, categoriaId, prioridade, setor, equipeId);
        return calcularIndicadores(chamados);
    }

    @Transactional(readOnly = true)
    public byte[] exportarCsv(
            LocalDateTime dataInicio,
            LocalDateTime dataFim,
            UUID categoriaId,
            Prioridade prioridade,
            String setor,
            UUID equipeId
    ) {
        List<Chamado> chamados = buscarChamadosFiltrados(dataInicio, dataFim, categoriaId, prioridade, setor, equipeId);
        IndicadoresResult ind = calcularIndicadores(chamados);

        StringBuilder sb = new StringBuilder();
        sb.append("Protocolo,Titulo,Status,Prioridade,Setor,Categoria,Equipe,Solicitante,Tecnico,DataAbertura,DataEncerramento\n");
        for (Chamado c : chamados) {
            sb.append(csvEscape(c.getProtocolo())).append(',')
                    .append(csvEscape(c.getTitulo())).append(',')
                    .append(csvEscape(c.getStatus().name())).append(',')
                    .append(csvEscape(c.getPrioridade().name())).append(',')
                    .append(csvEscape(c.getSetor())).append(',')
                    .append(csvEscape(c.getCategoria().getNome())).append(',')
                    .append(csvEscape(c.getEquipe() != null ? c.getEquipe().getNome() : "")).append(',')
                    .append(csvEscape(c.getSolicitante().getNome())).append(',')
                    .append(csvEscape(c.getTecnico() != null ? c.getTecnico().getNome() : "")).append(',')
                    .append(csvEscape(c.getDataAbertura() != null ? c.getDataAbertura().format(DATE_TIME_FMT) : "")).append(',')
                    .append(csvEscape(c.getDataEncerramento() != null ? c.getDataEncerramento().format(DATE_TIME_FMT) : ""))
                    .append('\n');
        }
        sb.append('\n');
        sb.append("Resumo,Valor\n");
        sb.append("Total de Chamados,").append(ind.totalChamados()).append('\n');
        sb.append("Concluidos,").append(ind.concluidos()).append('\n');
        sb.append("Pendentes,").append(ind.pendentes()).append('\n');
        sb.append("Total de Reaberturas,").append(ind.totalReaberturas()).append('\n');
        sb.append("Taxa de Reabertura (%),").append(ind.taxaReaberturaPercentual()).append('\n');
        sb.append("Tempo Medio de Atendimento (min),").append(ind.tempoMedioAtendimentoMinutos()).append('\n');

        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    @Transactional(readOnly = true)
    public byte[] exportarPdf(
            LocalDateTime dataInicio,
            LocalDateTime dataFim,
            UUID categoriaId,
            Prioridade prioridade,
            String setor,
            UUID equipeId
    ) {
        List<Chamado> chamados = buscarChamadosFiltrados(dataInicio, dataFim, categoriaId, prioridade, setor, equipeId);
        IndicadoresResult ind = calcularIndicadores(chamados);

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4.rotate(), 24, 24, 24, 24);
        try {
            PdfWriter.getInstance(document, baos);
            document.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16);
            Font sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11);
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 9);

            document.add(new Paragraph("Relatório Gerencial de Chamados de Suporte de TI", titleFont));
            document.add(new Paragraph("Gerado em: " + LocalDateTime.now().format(DATE_TIME_FMT), bodyFont));
            document.add(new Paragraph(" "));

            document.add(new Paragraph("Indicadores Consolidados", sectionFont));
            document.add(new Paragraph(
                    "Total: %d | Concluídos: %d | Pendentes: %d | Reaberturas: %d (%.2f%%) | Tempo Médio: %.2f min"
                            .formatted(
                                    ind.totalChamados(),
                                    ind.concluidos(),
                                    ind.pendentes(),
                                    ind.totalReaberturas(),
                                    ind.taxaReaberturaPercentual(),
                                    ind.tempoMedioAtendimentoMinutos()
                            ),
                    bodyFont
            ));
            document.add(new Paragraph(" "));

            PdfPTable table = new PdfPTable(7);
            table.setWidthPercentage(100);
            String[] headers = {"Protocolo", "Título", "Status", "Prioridade", "Setor", "Categoria", "Abertura"};
            for (String h : headers) {
                table.addCell(new PdfPCell(new Phrase(h, sectionFont)));
            }

            for (Chamado c : chamados) {
                table.addCell(new Phrase(c.getProtocolo(), bodyFont));
                table.addCell(new Phrase(c.getTitulo(), bodyFont));
                table.addCell(new Phrase(c.getStatus().name(), bodyFont));
                table.addCell(new Phrase(c.getPrioridade().name(), bodyFont));
                table.addCell(new Phrase(c.getSetor(), bodyFont));
                table.addCell(new Phrase(c.getCategoria().getNome(), bodyFont));
                table.addCell(new Phrase(c.getDataAbertura().format(DATE_TIME_FMT), bodyFont));
            }
            document.add(table);
        } finally {
            document.close();
        }
        return baos.toByteArray();
    }

    private List<Chamado> buscarChamadosFiltrados(
            LocalDateTime dataInicio,
            LocalDateTime dataFim,
            UUID categoriaId,
            Prioridade prioridade,
            String setor,
            UUID equipeId
    ) {
        if (dataInicio != null && dataFim != null && dataInicio.isAfter(dataFim)) {
            throw new BusinessValidationException("A data inicial não pode ser posterior à data final.");
        }

        Specification<Chamado> spec = ChamadoSpecification.comFiltros(
                null,
                null,
                prioridade,
                setor,
                categoriaId,
                null,
                equipeId,
                dataInicio,
                dataFim,
                null,
                null
        );

        return chamadoRepository.findAll(spec, Sort.by(Sort.Direction.ASC, "dataAbertura"));
    }

    private IndicadoresResult calcularIndicadores(List<Chamado> chamados) {
        long total = chamados.size();
        long concluidos = 0L;
        double somaMinutosConcluidos = 0.0;
        long qtdComTempo = 0L;

        Map<StatusChamado, Long> statusCount = new EnumMap<>(StatusChamado.class);
        for (StatusChamado s : StatusChamado.values()) {
            statusCount.put(s, 0L);
        }
        Map<Prioridade, Long> prioridadeCount = new EnumMap<>(Prioridade.class);
        for (Prioridade p : Prioridade.values()) {
            prioridadeCount.put(p, 0L);
        }
        Map<String, Long> porCategoria = new LinkedHashMap<>();
        Map<String, Long> porEquipe = new LinkedHashMap<>();

        List<UUID> ids = new ArrayList<>(chamados.size());
        for (Chamado c : chamados) {
            ids.add(c.getId());
            statusCount.merge(c.getStatus(), 1L, Long::sum);
            prioridadeCount.merge(c.getPrioridade(), 1L, Long::sum);
            porCategoria.merge(c.getCategoria().getNome(), 1L, Long::sum);
            String nomeEquipe = c.getEquipe() != null ? c.getEquipe().getNome() : "Sem equipe";
            porEquipe.merge(nomeEquipe, 1L, Long::sum);

            if (c.getStatus() == StatusChamado.CONCLUIDO) {
                concluidos++;
                if (c.getDataAbertura() != null && c.getDataEncerramento() != null) {
                    long segundos = Math.max(0L, Duration.between(c.getDataAbertura(), c.getDataEncerramento()).toSeconds());
                    somaMinutosConcluidos += segundos / 60.0;
                    qtdComTempo++;
                }
            }
        }

        long pendentes = total - concluidos;
        long totalReaberturas = ids.isEmpty()
                ? 0L
                : historicoChamadoRepository.countByChamadoIdInAndAcao(ids, AcaoHistorico.REABERTURA);
        long chamadosReabertosDistintos = ids.isEmpty()
                ? 0L
                : historicoChamadoRepository.countDistinctChamadosByChamadoIdInAndAcao(ids, AcaoHistorico.REABERTURA);

        double taxaReabertura = total == 0L ? 0.0 : arredondar((chamadosReabertosDistintos * 100.0) / total);
        double tempoMedio = qtdComTempo == 0L ? 0.0 : arredondar(somaMinutosConcluidos / qtdComTempo);

        Map<String, Long> porStatus = new LinkedHashMap<>();
        statusCount.forEach((k, v) -> porStatus.put(k.name(), v));

        Map<String, Long> porPrioridade = new LinkedHashMap<>();
        prioridadeCount.forEach((k, v) -> porPrioridade.put(k.name(), v));

        return new IndicadoresResult(
                total,
                concluidos,
                pendentes,
                totalReaberturas,
                taxaReabertura,
                tempoMedio,
                porStatus,
                porPrioridade,
                porCategoria,
                porEquipe
        );
    }

    private double arredondar(double valor) {
        return BigDecimal.valueOf(valor).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private String csvEscape(String value) {
        if (value == null) {
            return "";
        }
        boolean needsQuotes = value.contains(",") || value.contains("\"") || value.contains("\n") || value.contains("\r");
        String escaped = value.replace("\"", "\"\"");
        return needsQuotes ? "\"" + escaped + "\"" : escaped;
    }
}
