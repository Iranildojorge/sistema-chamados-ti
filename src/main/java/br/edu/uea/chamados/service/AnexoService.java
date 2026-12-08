package br.edu.uea.chamados.service;

import br.edu.uea.chamados.config.StorageProperties;
import br.edu.uea.chamados.domain.enums.AcaoHistorico;
import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.enums.StatusChamado;
import br.edu.uea.chamados.domain.model.Anexo;
import br.edu.uea.chamados.domain.model.Chamado;
import br.edu.uea.chamados.domain.model.Usuario;
import br.edu.uea.chamados.event.ChamadoStatusAlteradoEvent;
import br.edu.uea.chamados.exception.BusinessConflictException;
import br.edu.uea.chamados.exception.BusinessValidationException;
import br.edu.uea.chamados.exception.ForbiddenOperationException;
import br.edu.uea.chamados.exception.ResourceNotFoundException;
import br.edu.uea.chamados.repository.AnexoRepository;
import br.edu.uea.chamados.repository.ChamadoRepository;
import br.edu.uea.chamados.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AnexoService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("png", "jpg", "jpeg", "pdf", "txt");
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/png",
            "image/jpeg",
            "application/pdf",
            "text/plain"
    );

    private final AnexoRepository anexoRepository;
    private final ChamadoRepository chamadoRepository;
    private final UsuarioRepository usuarioRepository;
    private final StorageProperties storageProperties;
    private final ApplicationEventPublisher eventPublisher;

    public record AnexoDownload(Anexo anexo, byte[] conteudo) {
    }

    @Transactional
    public Anexo adicionarAnexo(UUID chamadoId, UUID usuarioId, Papel papel, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessValidationException("O arquivo do anexo não pode estar vazio.");
        }
        try {
            return adicionarAnexo(
                    chamadoId,
                    usuarioId,
                    papel,
                    file.getOriginalFilename(),
                    file.getContentType(),
                    file.getBytes()
            );
        } catch (IOException ex) {
            throw new BusinessValidationException("Falha ao ler o conteúdo do arquivo enviado.");
        }
    }

    @Transactional
    public Anexo adicionarAnexo(
            UUID chamadoId,
            UUID usuarioId,
            Papel papel,
            String nomeOriginal,
            String contentType,
            byte[] bytes
    ) {
        if (bytes == null || bytes.length == 0) {
            throw new BusinessValidationException("O arquivo do anexo não pode estar vazio.");
        }
        if (bytes.length > storageProperties.getMaxFileSizeBytes()) {
            throw new BusinessValidationException("O arquivo excede o limite máximo permitido de 5 MB.");
        }

        String nomeSanitizado = sanitizarNomeArquivo(nomeOriginal);
        String extensao = extrairExtensao(nomeSanitizado);
        if (!ALLOWED_EXTENSIONS.contains(extensao)) {
            throw new BusinessValidationException("Formato de arquivo não permitido. Use PNG, JPG, JPEG, PDF ou TXT.");
        }
        String tipoNormalizado = (contentType != null && !contentType.isBlank())
                ? contentType.toLowerCase(Locale.ROOT).split(";")[0].trim()
                : inferirContentType(extensao);
        if (!ALLOWED_CONTENT_TYPES.contains(tipoNormalizado)) {
            throw new BusinessValidationException("Tipo de conteúdo não suportado para anexo: " + tipoNormalizado);
        }

        Chamado chamado = chamadoRepository.findById(chamadoId)
                .orElseThrow(() -> new ResourceNotFoundException("Chamado não encontrado."));
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));

        validarPermissaoUpload(chamado, usuarioId, papel);

        String nomeArmazenado = UUID.randomUUID() + "." + extensao;
        Path diretorio = Paths.get(storageProperties.getAnexosDir()).toAbsolutePath().normalize();
        Path destino = diretorio.resolve(nomeArmazenado).normalize();
        if (!destino.startsWith(diretorio)) {
            throw new BusinessValidationException("Caminho de armazenamento inválido.");
        }

        try {
            Files.createDirectories(diretorio);
            Files.write(destino, bytes);
        } catch (IOException ex) {
            throw new IllegalStateException("Erro ao salvar o arquivo do anexo no armazenamento local.", ex);
        }

        Anexo anexo = new Anexo(
                chamado,
                usuario,
                nomeSanitizado,
                tipoNormalizado,
                (long) bytes.length,
                nomeArmazenado
        );
        anexo = anexoRepository.saveAndFlush(anexo);

        eventPublisher.publishEvent(new ChamadoStatusAlteradoEvent(
                chamado.getId(),
                chamado.getProtocolo(),
                AcaoHistorico.ANEXO_ADICIONADO,
                chamado.getStatus(),
                chamado.getStatus(),
                usuario.getId(),
                chamado.getSolicitante().getId(),
                chamado.getTecnico() != null ? chamado.getTecnico().getId() : null,
                null,
                chamado.getEquipe() != null ? chamado.getEquipe().getId() : null,
                false,
                "Anexo adicionado: %s (%d bytes).".formatted(nomeSanitizado, bytes.length),
                LocalDateTime.now()
        ));

        return anexo;
    }

    @Transactional(readOnly = true)
    public List<Anexo> listarPorChamado(UUID chamadoId, UUID usuarioId, Papel papel) {
        Chamado chamado = chamadoRepository.findById(chamadoId)
                .orElseThrow(() -> new ResourceNotFoundException("Chamado não encontrado."));
        validarPermissaoLeitura(chamado, usuarioId, papel);
        return anexoRepository.findByChamadoIdOrderByDataEnvioAsc(chamadoId);
    }

    @Transactional(readOnly = true)
    public AnexoDownload baixarAnexo(UUID chamadoId, UUID anexoId, UUID usuarioId, Papel papel) {
        Chamado chamado = chamadoRepository.findById(chamadoId)
                .orElseThrow(() -> new ResourceNotFoundException("Chamado não encontrado."));
        validarPermissaoLeitura(chamado, usuarioId, papel);

        Anexo anexo = anexoRepository.findByIdAndChamadoId(anexoId, chamadoId)
                .orElseThrow(() -> new ResourceNotFoundException("Anexo não encontrado para este chamado."));

        Path diretorio = Paths.get(storageProperties.getAnexosDir()).toAbsolutePath().normalize();
        Path arquivo = diretorio.resolve(anexo.getCaminhoArmazenamento()).normalize();
        if (!arquivo.startsWith(diretorio) || !Files.exists(arquivo)) {
            throw new ResourceNotFoundException("Conteúdo físico do anexo não encontrado.");
        }

        try {
            return new AnexoDownload(anexo, Files.readAllBytes(arquivo));
        } catch (IOException ex) {
            throw new IllegalStateException("Erro ao ler o arquivo do anexo.", ex);
        }
    }

    private void validarPermissaoUpload(Chamado chamado, UUID usuarioId, Papel papel) {
        if (chamado.getStatus() == StatusChamado.CONCLUIDO) {
            throw new BusinessConflictException("Não é permitido adicionar anexos a um chamado já CONCLUIDO.");
        }
        switch (papel) {
            case SOLICITANTE -> {
                if (!chamado.getSolicitante().getId().equals(usuarioId)) {
                    throw new ForbiddenOperationException("Você não pode anexar arquivos em chamados de outro solicitante.");
                }
            }
            case ATENDENTE -> {
                if (chamado.getStatus() != StatusChamado.ABERTO) {
                    throw new BusinessConflictException("Atendentes só podem anexar arquivos enquanto o chamado estiver ABERTO.");
                }
            }
            case TECNICO -> {
                if (chamado.getStatus() != StatusChamado.EM_ATENDIMENTO
                        || chamado.getTecnico() == null
                        || !chamado.getTecnico().getId().equals(usuarioId)) {
                    throw new ForbiddenOperationException("Apenas o técnico responsável pelo chamado em atendimento pode anexar arquivos.");
                }
            }
            case ADMIN -> {
                // Permitido enquanto não concluído
            }
        }
    }

    private void validarPermissaoLeitura(Chamado chamado, UUID usuarioId, Papel papel) {
        if (papel == Papel.SOLICITANTE && !chamado.getSolicitante().getId().equals(usuarioId)) {
            throw new ForbiddenOperationException("Você não possui permissão para acessar os anexos deste chamado.");
        }
    }

    private String sanitizarNomeArquivo(String nomeOriginal) {
        if (nomeOriginal == null || nomeOriginal.isBlank()) {
            throw new BusinessValidationException("Nome do arquivo é obrigatório.");
        }
        String base = Paths.get(nomeOriginal).getFileName().toString().trim();
        String limpo = base.replaceAll("[^a-zA-Z0-9._-]", "_");
        if (limpo.isBlank() || !limpo.contains(".")) {
            throw new BusinessValidationException("Nome de arquivo inválido ou sem extensão.");
        }
        return limpo;
    }

    private String extrairExtensao(String nomeArquivo) {
        int idx = nomeArquivo.lastIndexOf('.');
        if (idx < 0 || idx == nomeArquivo.length() - 1) {
            return "";
        }
        return nomeArquivo.substring(idx + 1).toLowerCase(Locale.ROOT);
    }

    private String inferirContentType(String extensao) {
        return switch (extensao) {
            case "png" -> "image/png";
            case "jpg", "jpeg" -> "image/jpeg";
            case "pdf" -> "application/pdf";
            case "txt" -> "text/plain";
            default -> "application/octet-stream";
        };
    }
}
