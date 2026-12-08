package br.edu.uea.chamados.service;

import br.edu.uea.chamados.domain.model.Equipe;
import br.edu.uea.chamados.exception.BusinessConflictException;
import br.edu.uea.chamados.exception.BusinessValidationException;
import br.edu.uea.chamados.exception.ResourceNotFoundException;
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
public class EquipeService {

    private final EquipeRepository equipeRepository;

    @Transactional
    public Equipe criar(String nome, String setor) {
        validarCampos(nome, setor);
        String nomeLimpo = nome.trim();
        if (equipeRepository.existsByNomeIgnoreCase(nomeLimpo)) {
            throw new BusinessConflictException("Já existe uma equipe cadastrada com o nome informado.");
        }
        Equipe equipe = equipeRepository.saveAndFlush(new Equipe(nomeLimpo, setor.trim()));
        log.info("Auditoria ADMIN: equipe criada id={} nome={} setor={}", equipe.getId(), equipe.getNome(), equipe.getSetor());
        return equipe;
    }

    @Transactional(readOnly = true)
    public List<Equipe> listar(boolean apenasAtivas) {
        return apenasAtivas
                ? equipeRepository.findByAtivaTrueOrderByNomeAsc()
                : equipeRepository.findAllByOrderByNomeAsc();
    }

    @Transactional(readOnly = true)
    public Equipe buscarPorId(UUID id) {
        return equipeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Equipe não encontrada."));
    }

    @Transactional
    public Equipe atualizar(UUID id, String nome, String setor) {
        validarCampos(nome, setor);
        Equipe equipe = buscarPorId(id);
        String nomeLimpo = nome.trim();
        if (equipeRepository.existsByNomeIgnoreCaseAndIdNot(nomeLimpo, id)) {
            throw new BusinessConflictException("Já existe outra equipe cadastrada com o nome informado.");
        }
        equipe.setNome(nomeLimpo);
        equipe.setSetor(setor.trim());
        Equipe salva = equipeRepository.saveAndFlush(equipe);
        log.info("Auditoria ADMIN: equipe atualizada id={} nome={} setor={}", salva.getId(), salva.getNome(), salva.getSetor());
        return salva;
    }

    @Transactional
    public Equipe alterarStatus(UUID id, boolean ativa) {
        Equipe equipe = buscarPorId(id);
        equipe.setAtiva(ativa);
        Equipe salva = equipeRepository.saveAndFlush(equipe);
        log.info("Auditoria ADMIN: status da equipe id={} alterado para ativa={}", salva.getId(), ativa);
        return salva;
    }

    private void validarCampos(String nome, String setor) {
        if (nome == null || nome.isBlank()) {
            throw new BusinessValidationException("O nome da equipe é obrigatório.");
        }
        if (setor == null || setor.isBlank()) {
            throw new BusinessValidationException("O setor da equipe é obrigatório.");
        }
    }
}
