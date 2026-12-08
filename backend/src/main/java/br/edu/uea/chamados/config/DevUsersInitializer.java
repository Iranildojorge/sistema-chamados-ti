package br.edu.uea.chamados.config;

import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.model.Equipe;
import br.edu.uea.chamados.repository.UsuarioRepository;
import br.edu.uea.chamados.service.CategoriaService;
import br.edu.uea.chamados.service.EquipeService;
import br.edu.uea.chamados.service.UsuarioService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Garante em ambiente dev a existência de usuários iniciais (um para cada papel) com senhas BCrypt
 * caso o banco H2 esteja vazio (ex.: antes da adição do data.sql completo na Fase 5).
 */
@Component
@Profile("dev")
@RequiredArgsConstructor
@Slf4j
public class DevUsersInitializer implements ApplicationRunner {

    private final UsuarioRepository usuarioRepository;
    private final EquipeService equipeService;
    private final CategoriaService categoriaService;
    private final UsuarioService usuarioService;

    @Override
    public void run(ApplicationArguments args) {
        if (usuarioRepository.count() > 0) {
            return;
        }

        Equipe suporteN1 = equipeService.criar("Suporte Nível 1", "Infraestrutura");
        categoriaService.criar("Hardware", suporteN1.getId());

        usuarioService.criar(
                "Administrador TI", "ADM001", "admin@uea.edu.br", "Admin@123",
                Papel.ADMIN, null, null, null, null, null
        );
        usuarioService.criar(
                "Ana Atendente", "ATD001", "atendente@uea.edu.br", "Atendente@123",
                Papel.ATENDENTE, null, null, null, null, "3100"
        );
        usuarioService.criar(
                "Carlos Técnico", "TEC001", "tecnico1@uea.edu.br", "Tecnico@123",
                Papel.TECNICO, null, null, "Estações de Trabalho", suporteN1.getId(), null
        );
        usuarioService.criar(
                "Maria Solicitante", "SOL001", "solicitante1@uea.edu.br", "Solicitante@123",
                Papel.SOLICITANTE, "Financeiro", "92999990001", null, null, null
        );

        log.info("Perfil dev inicializado com usuários BCrypt de teste (ADMIN, ATENDENTE, TECNICO, SOLICITANTE).");
    }
}
