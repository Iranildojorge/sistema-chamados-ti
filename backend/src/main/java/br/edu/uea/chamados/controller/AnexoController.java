package br.edu.uea.chamados.controller;

import br.edu.uea.chamados.domain.model.Anexo;
import br.edu.uea.chamados.dto.DtoMapper;
import br.edu.uea.chamados.dto.anexo.AnexoResponse;
import br.edu.uea.chamados.security.CurrentUserProvider;
import br.edu.uea.chamados.service.AnexoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/chamados/{chamadoId}/anexos")
@PreAuthorize("hasAnyRole('SOLICITANTE','TECNICO','ATENDENTE','ADMIN')")
@Tag(name = "Anexos", description = "Upload, listagem e download seguro de evidências em chamados (até 5 MB)")
@RequiredArgsConstructor
public class AnexoController {

    private final AnexoService anexoService;
    private final CurrentUserProvider currentUserProvider;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Enviar anexo para um chamado (H1)",
            description = "Aceita arquivos PNG, JPG, JPEG, PDF ou TXT com tamanho máximo de 5 MB.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Anexo salvo com sucesso"),
            @ApiResponse(responseCode = "400", description = "Arquivo vazio, formato inválido ou acima de 5 MB"),
            @ApiResponse(responseCode = "403", description = "Sem permissão para anexar neste chamado"),
            @ApiResponse(responseCode = "409", description = "Chamado já concluído ou fora do status permitido")
    })
    public ResponseEntity<AnexoResponse> upload(
            @PathVariable UUID chamadoId,
            @RequestParam("file") MultipartFile file
    ) {
        Anexo anexo = anexoService.adicionarAnexo(
                chamadoId,
                currentUserProvider.getCurrentUserId(),
                currentUserProvider.getCurrentUserRole(),
                file
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(DtoMapper.toAnexo(anexo));
    }

    @GetMapping
    @Operation(summary = "Listar anexos de um chamado")
    public ResponseEntity<List<AnexoResponse>> listar(@PathVariable UUID chamadoId) {
        List<AnexoResponse> anexos = anexoService.listarPorChamado(
                        chamadoId,
                        currentUserProvider.getCurrentUserId(),
                        currentUserProvider.getCurrentUserRole()
                ).stream()
                .map(DtoMapper::toAnexo)
                .toList();
        return ResponseEntity.ok(anexos);
    }

    @GetMapping("/{anexoId}/download")
    @Operation(summary = "Baixar conteúdo de um anexo")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Arquivo retornado com sucesso"),
            @ApiResponse(responseCode = "403", description = "Acesso negado"),
            @ApiResponse(responseCode = "404", description = "Chamado ou anexo não encontrado")
    })
    public ResponseEntity<byte[]> download(
            @PathVariable UUID chamadoId,
            @PathVariable UUID anexoId
    ) {
        AnexoService.AnexoDownload download = anexoService.baixarAnexo(
                chamadoId,
                anexoId,
                currentUserProvider.getCurrentUserId(),
                currentUserProvider.getCurrentUserRole()
        );

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(download.anexo().getTipoConteudo()));
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename(download.anexo().getNomeArquivo(), StandardCharsets.UTF_8)
                .build());
        headers.setContentLength(download.conteudo().length);

        return ResponseEntity.ok().headers(headers).body(download.conteudo());
    }
}
