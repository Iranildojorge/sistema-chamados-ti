package br.edu.uea.chamados.dto;

import br.edu.uea.chamados.domain.model.Anexo;
import br.edu.uea.chamados.domain.model.Atendente;
import br.edu.uea.chamados.domain.model.Categoria;
import br.edu.uea.chamados.domain.model.Chamado;
import br.edu.uea.chamados.domain.model.Equipe;
import br.edu.uea.chamados.domain.model.HistoricoChamado;
import br.edu.uea.chamados.domain.model.Notificacao;
import br.edu.uea.chamados.domain.model.Solicitante;
import br.edu.uea.chamados.domain.model.Tecnico;
import br.edu.uea.chamados.domain.model.Usuario;
import br.edu.uea.chamados.dto.admin.CategoriaResponse;
import br.edu.uea.chamados.dto.admin.EquipeResponse;
import br.edu.uea.chamados.dto.admin.UsuarioResponse;
import br.edu.uea.chamados.dto.anexo.AnexoResponse;
import br.edu.uea.chamados.dto.chamado.ChamadoDetalheResponse;
import br.edu.uea.chamados.dto.chamado.ChamadoResumoResponse;
import br.edu.uea.chamados.dto.chamado.HistoricoChamadoResponse;
import br.edu.uea.chamados.dto.notificacao.NotificacaoResponse;
import br.edu.uea.chamados.dto.relatorio.IndicadoresRelatorioResponse;
import br.edu.uea.chamados.service.RelatorioService;

public final class DtoMapper {

    private DtoMapper() {
    }

    public static ChamadoResumoResponse toResumo(Chamado c) {
        return new ChamadoResumoResponse(
                c.getId(),
                c.getProtocolo(),
                c.getTitulo(),
                c.getSetor(),
                c.getPrioridade(),
                c.getStatus(),
                c.getDataAbertura(),
                c.getSolicitante().getId(),
                c.getSolicitante().getNome(),
                c.getTecnico() != null ? c.getTecnico().getId() : null,
                c.getTecnico() != null ? c.getTecnico().getNome() : null,
                c.getCategoria().getId(),
                c.getCategoria().getNome(),
                c.getEquipe() != null ? c.getEquipe().getId() : null,
                c.getEquipe() != null ? c.getEquipe().getNome() : null
        );
    }

    public static ChamadoDetalheResponse toDetalhe(Chamado c) {
        return new ChamadoDetalheResponse(
                c.getId(),
                c.getProtocolo(),
                c.getTitulo(),
                c.getDescricao(),
                c.getEquipamento(),
                c.getSetor(),
                c.getPrioridade(),
                c.getStatus(),
                c.getDataAbertura(),
                c.getDataEncerramento(),
                c.getDiagnostico(),
                c.getSolucao(),
                c.getSolicitante().getId(),
                c.getSolicitante().getNome(),
                c.getTecnico() != null ? c.getTecnico().getId() : null,
                c.getTecnico() != null ? c.getTecnico().getNome() : null,
                c.getAtendente() != null ? c.getAtendente().getId() : null,
                c.getAtendente() != null ? c.getAtendente().getNome() : null,
                c.getCategoria().getId(),
                c.getCategoria().getNome(),
                c.getEquipe() != null ? c.getEquipe().getId() : null,
                c.getEquipe() != null ? c.getEquipe().getNome() : null
        );
    }

    public static HistoricoChamadoResponse toHistorico(HistoricoChamado h) {
        return new HistoricoChamadoResponse(
                h.getId(),
                h.getChamado().getId(),
                h.getAutor().getId(),
                h.getAutor().getNome(),
                h.getDataHora(),
                h.getAcao(),
                h.getStatusAnterior(),
                h.getStatusNovo(),
                h.getObservacao()
        );
    }

    public static AnexoResponse toAnexo(Anexo a) {
        return new AnexoResponse(
                a.getId(),
                a.getChamado().getId(),
                a.getEnviadoPor().getId(),
                a.getEnviadoPor().getNome(),
                a.getNomeArquivo(),
                a.getTipoConteudo(),
                a.getTamanhoBytes(),
                a.getDataEnvio()
        );
    }

    public static NotificacaoResponse toNotificacao(Notificacao n) {
        return new NotificacaoResponse(
                n.getId(),
                n.getChamado().getId(),
                n.getChamado().getProtocolo(),
                n.getMensagem(),
                n.getDataEnvio(),
                n.isLida()
        );
    }

    public static EquipeResponse toEquipe(Equipe e) {
        return new EquipeResponse(
                e.getId(),
                e.getNome(),
                e.getSetor(),
                e.isAtiva(),
                e.getCriadoEm(),
                e.getAtualizadoEm()
        );
    }

    public static CategoriaResponse toCategoria(Categoria c) {
        return new CategoriaResponse(
                c.getId(),
                c.getNome(),
                c.isAtiva(),
                c.getEquipeResponsavel() != null ? c.getEquipeResponsavel().getId() : null,
                c.getEquipeResponsavel() != null ? c.getEquipeResponsavel().getNome() : null,
                c.getCriadoEm(),
                c.getAtualizadoEm()
        );
    }

    public static UsuarioResponse toUsuario(Usuario u) {
        String setor = null;
        String contato = null;
        String especialidade = null;
        java.util.UUID equipeId = null;
        String equipeNome = null;
        String ramal = null;

        if (u instanceof Solicitante s) {
            setor = s.getSetor();
            contato = s.getContato();
        } else if (u instanceof Tecnico t) {
            especialidade = t.getEspecialidade();
            if (t.getEquipe() != null) {
                equipeId = t.getEquipe().getId();
                equipeNome = t.getEquipe().getNome();
            }
        } else if (u instanceof Atendente a) {
            ramal = a.getRamal();
        }

        return new UsuarioResponse(
                u.getId(),
                u.getNome(),
                u.getMatricula(),
                u.getEmail(),
                u.getPapel(),
                u.isAtivo(),
                setor,
                contato,
                especialidade,
                equipeId,
                equipeNome,
                ramal,
                u.getCriadoEm(),
                u.getAtualizadoEm()
        );
    }

    public static IndicadoresRelatorioResponse toIndicadores(RelatorioService.IndicadoresResult r) {
        return new IndicadoresRelatorioResponse(
                r.totalChamados(),
                r.concluidos(),
                r.pendentes(),
                r.totalReaberturas(),
                r.taxaReaberturaPercentual(),
                r.tempoMedioAtendimentoMinutos(),
                r.porStatus(),
                r.porPrioridade(),
                r.porCategoria(),
                r.porEquipe()
        );
    }
}
