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
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Popula cadastros iniciais mínimos no PostgreSQL apenas no primeiro boot (banco vazio),
 * mantendo idempotência total entre reinicializações do container.
 */
@Component
@Profile("prod")
@ConditionalOnProperty(name = "app.bootstrap.seed-enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
@Slf4j
public class ProdSeedInitializer implements ApplicationRunner {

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
        Equipe redes = equipeService.criar("Redes e Conectividade", "Infraestrutura");
        Equipe sistemas = equipeService.criar("Sistemas Corporativos", "Aplicações");

        categoriaService.criar("Hardware", suporteN1.getId());
        categoriaService.criar("Impressoras", suporteN1.getId());
        categoriaService.criar("Rede e Internet", redes.getId());
        categoriaService.criar("Sistemas Internos", sistemas.getId());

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
                "Maria Financeiro", "SOL001", "solicitante1@uea.edu.br", "Solicitante@123",
                Papel.SOLICITANTE, "Financeiro", "92999990001", null, null, null
        );

        log.info("Base PostgreSQL (prod) inicializada com equipes, categorias e usuários BCrypt iniciais.");
    }
}
