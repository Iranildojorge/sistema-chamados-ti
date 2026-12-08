package br.edu.uea.chamados.controller;

import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.dto.DtoMapper;
import br.edu.uea.chamados.dto.relatorio.FormatoRelatorio;
import br.edu.uea.chamados.dto.relatorio.IndicadoresRelatorioResponse;
import br.edu.uea.chamados.service.RelatorioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.UUID;

@RestController
@RequestMapping("/api/relatorios")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Relatórios", description = "Indicadores operacionais e exportação gerencial em PDF e CSV (H12 — ADMIN)")
@RequiredArgsConstructor
public class RelatorioController {

    private final RelatorioService relatorioService;

    @GetMapping("/indicadores")
    @Operation(summary = "Consultar indicadores gerenciais (H12 — ADMIN)",
            description = "Retorna total de chamados, concluídos, pendentes, reaberturas, taxa de reabertura e tempo médio de atendimento.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Indicadores calculados com sucesso"),
            @ApiResponse(responseCode = "400", description = "Período inválido (dataInicio > dataFim)"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_ADMIN")
    })
    public ResponseEntity<IndicadoresRelatorioResponse> indicadores(
            @Parameter(description = "Data/hora inicial (ISO-8601)") @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dataInicio,
            @Parameter(description = "Data/hora final (ISO-8601)") @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dataFim,
            @Parameter(description = "Filtrar por categoria") @RequestParam(required = false) UUID categoriaId,
            @Parameter(description = "Filtrar por prioridade") @RequestParam(required = false) Prioridade prioridade,
            @Parameter(description = "Filtrar por setor") @RequestParam(required = false) String setor,
            @Parameter(description = "Filtrar por equipe") @RequestParam(required = false) UUID equipeId
    ) {
        RelatorioService.IndicadoresResult result = relatorioService.gerarIndicadores(
                dataInicio,
                dataFim,
                categoriaId,
                prioridade,
                setor,
                equipeId
        );
        return ResponseEntity.ok(DtoMapper.toIndicadores(result));
    }

    @GetMapping("/exportar")
    @Operation(summary = "Exportar relatório filtrado em PDF ou CSV (H12 — ADMIN)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Arquivo PDF ou CSV gerado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Formato ou período inválido"),
            @ApiResponse(responseCode = "403", description = "Acesso restrito a ROLE_ADMIN")
    })
    public ResponseEntity<byte[]> exportar(
            @Parameter(description = "Formato de exportação: PDF ou CSV", required = true) @RequestParam FormatoRelatorio formato,
            @Parameter(description = "Data/hora inicial (ISO-8601)") @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dataInicio,
            @Parameter(description = "Data/hora final (ISO-8601)") @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dataFim,
            @Parameter(description = "Filtrar por categoria") @RequestParam(required = false) UUID categoriaId,
            @Parameter(description = "Filtrar por prioridade") @RequestParam(required = false) Prioridade prioridade,
            @Parameter(description = "Filtrar por setor") @RequestParam(required = false) String setor,
            @Parameter(description = "Filtrar por equipe") @RequestParam(required = false) UUID equipeId
    ) {
        if (formato == FormatoRelatorio.PDF) {
            byte[] pdf = relatorioService.exportarPdf(dataInicio, dataFim, categoriaId, prioridade, setor, equipeId);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDisposition(ContentDisposition.attachment()
                    .filename("relatorio-chamados.pdf", StandardCharsets.UTF_8)
                    .build());
            return ResponseEntity.ok().headers(headers).body(pdf);
        }

        byte[] csv = relatorioService.exportarCsv(dataInicio, dataFim, categoriaId, prioridade, setor, equipeId);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(new MediaType("text", "csv", StandardCharsets.UTF_8));
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename("relatorio-chamados.csv", StandardCharsets.UTF_8)
                .build());
        return ResponseEntity.ok().headers(headers).body(csv);
    }
}
