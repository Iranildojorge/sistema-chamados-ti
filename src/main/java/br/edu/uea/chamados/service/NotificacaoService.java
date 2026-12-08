package br.edu.uea.chamados.service;

import br.edu.uea.chamados.domain.model.Notificacao;
import br.edu.uea.chamados.exception.ForbiddenOperationException;
import br.edu.uea.chamados.exception.ResourceNotFoundException;
import br.edu.uea.chamados.repository.NotificacaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificacaoService {

    private final NotificacaoRepository notificacaoRepository;

    @Transactional(readOnly = true)
    public Page<Notificacao> listarPorUsuario(UUID usuarioId, boolean apenasNaoLidas, Pageable pageable) {
        if (apenasNaoLidas) {
            return notificacaoRepository.findByDestinatarioIdAndLidaFalseOrderByDataEnvioDesc(usuarioId, pageable);
        }
        return notificacaoRepository.findByDestinatarioIdOrderByDataEnvioDesc(usuarioId, pageable);
    }

    @Transactional
    public Notificacao marcarComoLida(UUID notificacaoId, UUID usuarioId) {
        Notificacao notificacao = notificacaoRepository.findWithDetailsById(notificacaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Notificação não encontrada."));

        if (!notificacao.getDestinatario().getId().equals(usuarioId)) {
            throw new ForbiddenOperationException("Você não tem permissão para alterar notificações de outro usuário.");
        }

        notificacao.setLida(true);
        return notificacaoRepository.saveAndFlush(notificacao);
    }

    @Transactional
    public int marcarTodasComoLidas(UUID usuarioId) {
        return notificacaoRepository.marcarTodasComoLidasPorDestinatario(usuarioId);
    }
}
