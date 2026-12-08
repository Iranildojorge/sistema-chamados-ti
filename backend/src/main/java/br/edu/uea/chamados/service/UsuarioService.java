package br.edu.uea.chamados.service;

import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.model.Administrador;
import br.edu.uea.chamados.domain.model.Atendente;
import br.edu.uea.chamados.domain.model.Equipe;
import br.edu.uea.chamados.domain.model.Solicitante;
import br.edu.uea.chamados.domain.model.Tecnico;
import br.edu.uea.chamados.domain.model.Usuario;
import br.edu.uea.chamados.exception.BusinessConflictException;
import br.edu.uea.chamados.exception.BusinessValidationException;
import br.edu.uea.chamados.exception.ResourceNotFoundException;
import br.edu.uea.chamados.repository.EquipeRepository;
import br.edu.uea.chamados.repository.SolicitanteRepository;
import br.edu.uea.chamados.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.hibernate.Hibernate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final SolicitanteRepository solicitanteRepository;
    private final EquipeRepository equipeRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public Usuario criar(
            String nome,
            String matricula,
            String email,
            String senhaPlain,
            Papel papel,
            String setor,
            String contato,
            String especialidade,
            UUID equipeId,
            String ramal
    ) {
        validarCamposComuns(nome, matricula, email, papel);
        if (senhaPlain == null || senhaPlain.length() < 6) {
            throw new BusinessValidationException("A senha é obrigatória e deve conter ao menos 6 caracteres.");
        }

        String matriculaLimpa = matricula.trim();
        String emailLimpo = email.trim().toLowerCase();

        if (usuarioRepository.existsByMatriculaIgnoreCase(matriculaLimpa)) {
            throw new BusinessConflictException("A matrícula informada já está em uso.");
        }
        if (usuarioRepository.existsByEmailIgnoreCase(emailLimpo)) {
            throw new BusinessConflictException("O e-mail informado já está em uso.");
        }

        String senhaHash = passwordEncoder.encode(senhaPlain);
        Usuario novoUsuario = switch (papel) {
            case SOLICITANTE -> {
                if (setor == null || setor.isBlank()) {
                    throw new BusinessValidationException("O setor é obrigatório para o perfil SOLICITANTE.");
                }
                yield new Solicitante(
                        nome.trim(),
                        matriculaLimpa,
                        emailLimpo,
                        senhaHash,
                        setor.trim(),
                        contato != null && !contato.isBlank() ? contato.trim() : null
                );
            }
            case TECNICO -> {
                if (especialidade == null || especialidade.isBlank()) {
                    throw new BusinessValidationException("A especialidade é obrigatória para o perfil TECNICO.");
                }
                if (equipeId == null) {
                    throw new BusinessValidationException("A equipe de atuação é obrigatória para o perfil TECNICO.");
                }
                Equipe equipe = equipeRepository.findById(equipeId)
                        .orElseThrow(() -> new ResourceNotFoundException("Equipe não encontrada."));
                if (!equipe.isAtiva()) {
                    throw new BusinessConflictException("Não é possível vincular um técnico a uma equipe desativada.");
                }
                yield new Tecnico(nome.trim(), matriculaLimpa, emailLimpo, senhaHash, especialidade.trim(), equipe);
            }
            case ATENDENTE -> new Atendente(
                    nome.trim(),
                    matriculaLimpa,
                    emailLimpo,
                    senhaHash,
                    ramal != null && !ramal.isBlank() ? ramal.trim() : null
            );
            case ADMIN -> new Administrador(nome.trim(), matriculaLimpa, emailLimpo, senhaHash);
        };

        Usuario salvo = usuarioRepository.saveAndFlush(novoUsuario);
        log.info("Auditoria ADMIN: usuário criado id={} matricula={} papel={}", salvo.getId(), salvo.getMatricula(), salvo.getPapel());
        return salvo;
    }

    @Transactional(readOnly = true)
    public Page<? extends Usuario> listar(
            Papel papelFiltro,
            String termo,
            Boolean ativo,
            Papel papelAutenticado,
            Pageable pageable
    ) {
        Page<? extends Usuario> page;
        if (papelAutenticado == Papel.ATENDENTE) {
            if (termo != null && !termo.isBlank()) {
                String t = termo.trim();
                page = solicitanteRepository.findByNomeContainingIgnoreCaseOrMatriculaContainingIgnoreCase(t, t, pageable);
            } else {
                page = solicitanteRepository.findAll(pageable);
            }
        } else if (papelFiltro != null) {
            page = usuarioRepository.findByPapel(papelFiltro, pageable);
        } else if (ativo != null) {
            page = usuarioRepository.findByAtivo(ativo, pageable);
        } else {
            page = usuarioRepository.findAll(pageable);
        }
        page.getContent().forEach(this::inicializarEquipeSeTecnico);
        return page;
    }

    @Transactional(readOnly = true)
    public Usuario buscarPorId(UUID id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));
        inicializarEquipeSeTecnico(usuario);
        return usuario;
    }

    @Transactional
    public Usuario atualizar(
            UUID id,
            String nome,
            String email,
            String setor,
            String contato,
            String especialidade,
            UUID equipeId,
            String ramal
    ) {
        Usuario usuario = buscarPorId(id);

        if (nome != null && !nome.isBlank()) {
            usuario.setNome(nome.trim());
        }
        if (email != null && !email.isBlank()) {
            String emailLimpo = email.trim().toLowerCase();
            if (usuarioRepository.existsByEmailIgnoreCaseAndIdNot(emailLimpo, id)) {
                throw new BusinessConflictException("O e-mail informado já está em uso por outro usuário.");
            }
            usuario.setEmail(emailLimpo);
        }

        if (usuario instanceof Solicitante solicitante) {
            if (setor != null && !setor.isBlank()) {
                solicitante.setSetor(setor.trim());
            }
            if (contato != null) {
                solicitante.setContato(contato.isBlank() ? null : contato.trim());
            }
        } else if (usuario instanceof Tecnico tecnico) {
            if (especialidade != null && !especialidade.isBlank()) {
                tecnico.setEspecialidade(especialidade.trim());
            }
            if (equipeId != null) {
                Equipe equipe = equipeRepository.findById(equipeId)
                        .orElseThrow(() -> new ResourceNotFoundException("Equipe não encontrada."));
                if (!equipe.isAtiva()) {
                    throw new BusinessConflictException("Não é possível associar o técnico a uma equipe desativada.");
                }
                tecnico.setEquipe(equipe);
            }
        } else if (usuario instanceof Atendente atendente && ramal != null) {
            atendente.setRamal(ramal.isBlank() ? null : ramal.trim());
        }

        Usuario salvo = usuarioRepository.saveAndFlush(usuario);
        log.info("Auditoria ADMIN: usuário atualizado id={} matricula={} papel={}", salvo.getId(), salvo.getMatricula(), salvo.getPapel());
        return salvo;
    }

    @Transactional
    public Usuario alterarStatus(UUID id, boolean ativo) {
        Usuario usuario = buscarPorId(id);
        usuario.setAtivo(ativo);
        Usuario salvo = usuarioRepository.saveAndFlush(usuario);
        inicializarEquipeSeTecnico(salvo);
        log.info("Auditoria ADMIN: status do usuário id={} alterado para ativo={}", salvo.getId(), ativo);
        return salvo;
    }

    private void inicializarEquipeSeTecnico(Usuario usuario) {
        if (usuario instanceof Tecnico tecnico && tecnico.getEquipe() != null) {
            Hibernate.initialize(tecnico.getEquipe());
        }
    }

    private void validarCamposComuns(String nome, String matricula, String email, Papel papel) {
        if (nome == null || nome.isBlank()) {
            throw new BusinessValidationException("O nome do usuário é obrigatório.");
        }
        if (matricula == null || matricula.isBlank()) {
            throw new BusinessValidationException("A matrícula do usuário é obrigatória.");
        }
        if (email == null || email.isBlank() || !email.contains("@")) {
            throw new BusinessValidationException("Um e-mail válido é obrigatório.");
        }
        if (papel == null) {
            throw new BusinessValidationException("O papel do usuário é obrigatório.");
        }
    }
}
