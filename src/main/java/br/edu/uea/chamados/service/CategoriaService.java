package br.edu.uea.chamados.service;

import br.edu.uea.chamados.domain.model.Categoria;
import br.edu.uea.chamados.domain.model.Equipe;
import br.edu.uea.chamados.exception.BusinessConflictException;
import br.edu.uea.chamados.exception.BusinessValidationException;
import br.edu.uea.chamados.exception.ResourceNotFoundException;
import br.edu.uea.chamados.repository.CategoriaRepository;
import br.edu.uea.chamados.repository.ChamadoRepository;
import br.edu.uea.chamados.repository.EquipeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;
    private final EquipeRepository equipeRepository;
    private final ChamadoRepository chamadoRepository;

    @Transactional
    public Categoria criar(String nome, UUID equipeResponsavelId) {
        if (nome == null || nome.isBlank()) {
            throw new BusinessValidationException("O nome da categoria é obrigatório.");
        }
        String nomeLimpo = nome.trim();
        if (categoriaRepository.existsByNomeIgnoreCase(nomeLimpo)) {
            throw new BusinessConflictException("Já existe uma categoria cadastrada com o nome informado.");
        }

        Equipe equipe = resolverEquipeOpcional(equipeResponsavelId);
        Categoria categoria = categoriaRepository.saveAndFlush(new Categoria(nomeLimpo, equipe));
        log.info("Auditoria ADMIN: categoria criada id={} nome={}", categoria.getId(), categoria.getNome());
        return categoria;
    }

    @Transactional(readOnly = true)
    public List<Categoria> listar(boolean apenasAtivas) {
        return apenasAtivas
                ? categoriaRepository.findByAtivaTrueOrderByNomeAsc()
                : categoriaRepository.findAllByOrderByNomeAsc();
    }

    @Transactional(readOnly = true)
    public Categoria buscarPorId(UUID id) {
        return categoriaRepository.findWithEquipeById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada."));
    }

    @Transactional
    public Categoria atualizar(UUID id, String nome, UUID equipeResponsavelId) {
        if (nome == null || nome.isBlank()) {
            throw new BusinessValidationException("O nome da categoria é obrigatório.");
        }
        Categoria categoria = buscarPorId(id);
        String nomeLimpo = nome.trim();
        if (categoriaRepository.existsByNomeIgnoreCaseAndIdNot(nomeLimpo, id)) {
            throw new BusinessConflictException("Já existe outra categoria cadastrada com o nome informado.");
        }
        Equipe equipe = resolverEquipeOpcional(equipeResponsavelId);
        categoria.setNome(nomeLimpo);
        categoria.setEquipeResponsavel(equipe);
        Categoria salva = categoriaRepository.saveAndFlush(categoria);
        log.info("Auditoria ADMIN: categoria atualizada id={} nome={}", salva.getId(), salva.getNome());
        return salva;
    }

    @Transactional
    public Categoria desativar(UUID id) {
        Categoria categoria = buscarPorId(id);
        categoria.setAtiva(false);
        Categoria salva = categoriaRepository.saveAndFlush(categoria);
        log.info("Auditoria ADMIN: categoria desativada id={} nome={}", salva.getId(), salva.getNome());
        return salva;
    }

    @Transactional
    public Categoria ativar(UUID id) {
        Categoria categoria = buscarPorId(id);
        categoria.setAtiva(true);
        Categoria salva = categoriaRepository.saveAndFlush(categoria);
        log.info("Auditoria ADMIN: categoria reativada id={} nome={}", salva.getId(), salva.getNome());
        return salva;
    }

    @Transactional
    public void excluir(UUID id) {
        Categoria categoria = buscarPorId(id);
        if (chamadoRepository.existsByCategoriaId(id)) {
            throw new BusinessConflictException(
                    "Não é possível excluir a categoria '%s' pois existem chamados vinculados. Utilize a desativação para preservar o histórico."
                            .formatted(categoria.getNome())
            );
        }
        categoriaRepository.delete(categoria);
        log.info("Auditoria ADMIN: categoria excluída id={} nome={}", id, categoria.getNome());
    }

    private Equipe resolverEquipeOpcional(UUID equipeResponsavelId) {
        if (equipeResponsavelId == null) {
            return null;
        }
        Equipe equipe = equipeRepository.findById(equipeResponsavelId)
                .orElseThrow(() -> new ResourceNotFoundException("Equipe responsável não encontrada."));
        if (!equipe.isAtiva()) {
            throw new BusinessConflictException("Não é possível vincular uma equipe desativada à categoria.");
        }
        return equipe;
    }
}
