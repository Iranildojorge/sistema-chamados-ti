package br.edu.uea.chamados.event;

import br.edu.uea.chamados.domain.model.Chamado;
import br.edu.uea.chamados.domain.model.HistoricoChamado;
import br.edu.uea.chamados.domain.model.Usuario;
import br.edu.uea.chamados.repository.ChamadoRepository;
import br.edu.uea.chamados.repository.HistoricoChamadoRepository;
import br.edu.uea.chamados.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
public class HistoricoChamadoListener {

    private final HistoricoChamadoRepository historicoChamadoRepository;
    private final ChamadoRepository chamadoRepository;
    private final UsuarioRepository usuarioRepository;

    @EventListener
    @Order(1)
    public void onChamadoStatusAlterado(ChamadoStatusAlteradoEvent event) {
        Chamado chamadoRef = chamadoRepository.getReferenceById(event.chamadoId());
        Usuario autorRef = usuarioRepository.getReferenceById(event.autorId());

        HistoricoChamado historico = new HistoricoChamado(
                chamadoRef,
                autorRef,
                event.acao(),
                event.statusAnterior(),
                event.statusNovo(),
                event.observacao()
        );
        historico.setDataHora(event.ocorridoEm() != null ? event.ocorridoEm() : LocalDateTime.now());
        historicoChamadoRepository.save(historico);
    }
}
