package br.edu.uea.chamados.event;

import br.edu.uea.chamados.domain.model.Chamado;
import br.edu.uea.chamados.domain.model.Notificacao;
import br.edu.uea.chamados.domain.model.Usuario;
import br.edu.uea.chamados.repository.AtendenteRepository;
import br.edu.uea.chamados.repository.ChamadoRepository;
import br.edu.uea.chamados.repository.NotificacaoRepository;
import br.edu.uea.chamados.repository.TecnicoRepository;
import br.edu.uea.chamados.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class NotificacaoChamadoListener {

    private final NotificacaoRepository notificacaoRepository;
    private final ChamadoRepository chamadoRepository;
    private final UsuarioRepository usuarioRepository;
    private final TecnicoRepository tecnicoRepository;
    private final AtendenteRepository atendenteRepository;

    @EventListener
    @Order(2)
    public void onChamadoStatusAlterado(ChamadoStatusAlteradoEvent event) {
        Set<UUID> destinatarios = resolverDestinatarios(event);
        if (destinatarios.isEmpty()) {
            return;
        }

        Chamado chamadoRef = chamadoRepository.getReferenceById(event.chamadoId());
        String mensagem = construirMensagem(event);
        LocalDateTime dataEnvio = event.ocorridoEm() != null ? event.ocorridoEm() : LocalDateTime.now();

        for (UUID destinatarioId : destinatarios) {
            Usuario destinatarioRef = usuarioRepository.getReferenceById(destinatarioId);
            Notificacao notificacao = new Notificacao(chamadoRef, destinatarioRef, mensagem);
            notificacao.setDataEnvio(dataEnvio);
            notificacaoRepository.save(notificacao);
        }
    }

    private Set<UUID> resolverDestinatarios(ChamadoStatusAlteradoEvent event) {
        Set<UUID> destinatarios = new LinkedHashSet<>();

        switch (event.acao()) {
            case ABERTURA -> {
                adicionarEquipeOuFilaGeral(event.equipeId(), destinatarios);
                if (event.abertoPorAtendente() && event.solicitanteId() != null) {
                    destinatarios.add(event.solicitanteId());
                }
            }
            case ENCAMINHAMENTO -> adicionarEquipeOuFilaGeral(event.equipeId(), destinatarios);
            case ASSUNCAO, REGISTRO_SOLUCAO -> {
                if (event.solicitanteId() != null) {
                    destinatarios.add(event.solicitanteId());
                }
            }
            case CONFIRMACAO_RESOLUCAO -> {
                if (event.tecnicoAtualId() != null) {
                    destinatarios.add(event.tecnicoAtualId());
                }
            }
            case REABERTURA -> {
                if (event.tecnicoAnteriorId() != null) {
                    destinatarios.add(event.tecnicoAnteriorId());
                }
                adicionarEquipeOuFilaGeral(event.equipeId(), destinatarios);
            }
            case ATUALIZACAO_DADOS, ANEXO_ADICIONADO -> {
                // Apenas histórico auditável; não altera status nem gera notificação de mudança de status.
            }
        }

        return destinatarios;
    }

    private void adicionarEquipeOuFilaGeral(UUID equipeId, Set<UUID> destinatarios) {
        if (equipeId != null) {
            tecnicoRepository.findByEquipeIdAndAtivoTrue(equipeId)
                    .forEach(t -> destinatarios.add(t.getId()));
        }
        if (destinatarios.isEmpty()) {
            tecnicoRepository.findByAtivoTrue().forEach(t -> destinatarios.add(t.getId()));
            atendenteRepository.findByAtivoTrue().forEach(a -> destinatarios.add(a.getId()));
        }
    }

    private String construirMensagem(ChamadoStatusAlteradoEvent event) {
        return switch (event.acao()) {
            case ABERTURA -> "Novo chamado %s aberto com status %s."
                    .formatted(event.protocolo(), event.statusNovo());
            case ENCAMINHAMENTO -> "Chamado %s classificado e encaminhado para atendimento."
                    .formatted(event.protocolo());
            case ASSUNCAO -> "Chamado %s assumido por um técnico e alterado para %s."
                    .formatted(event.protocolo(), event.statusNovo());
            case REGISTRO_SOLUCAO -> "Solução registrada para o chamado %s. Status alterado para %s."
                    .formatted(event.protocolo(), event.statusNovo());
            case CONFIRMACAO_RESOLUCAO -> "Resolução do chamado %s confirmada pelo solicitante. Status: %s."
                    .formatted(event.protocolo(), event.statusNovo());
            case REABERTURA -> "Chamado %s reaberto pelo solicitante e devolvido à fila (%s)."
                    .formatted(event.protocolo(), event.statusNovo());
            case ATUALIZACAO_DADOS, ANEXO_ADICIONADO -> "Chamado %s atualizado."
                    .formatted(event.protocolo());
        };
    }
}
