package br.edu.uea.chamados.security;

import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.domain.model.Categoria;
import br.edu.uea.chamados.domain.model.Chamado;
import br.edu.uea.chamados.domain.model.Equipe;
import br.edu.uea.chamados.domain.model.Usuario;
import br.edu.uea.chamados.dto.admin.CategoriaRequest;
import br.edu.uea.chamados.dto.admin.EquipeRequest;
import br.edu.uea.chamados.dto.auth.LoginRequest;
import br.edu.uea.chamados.dto.chamado.AbrirChamadoRequest;
import br.edu.uea.chamados.dto.chamado.RegistrarSolucaoRequest;
import br.edu.uea.chamados.repository.AnexoRepository;
import br.edu.uea.chamados.repository.CategoriaRepository;
import br.edu.uea.chamados.repository.ChamadoRepository;
import br.edu.uea.chamados.repository.EquipeRepository;
import br.edu.uea.chamados.repository.HistoricoChamadoRepository;
import br.edu.uea.chamados.repository.NotificacaoRepository;
import br.edu.uea.chamados.repository.UsuarioRepository;
import br.edu.uea.chamados.service.CategoriaService;
import br.edu.uea.chamados.service.ChamadoService;
import br.edu.uea.chamados.service.EquipeService;
import br.edu.uea.chamados.service.UsuarioService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityRbacIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EquipeService equipeService;

    @Autowired
    private CategoriaService categoriaService;

    @Autowired
    private UsuarioService usuarioService;

    @Autowired
    private ChamadoService chamadoService;

    @Autowired
    private NotificacaoRepository notificacaoRepository;

    @Autowired
    private AnexoRepository anexoRepository;

    @Autowired
    private HistoricoChamadoRepository historicoChamadoRepository;

    @Autowired
    private ChamadoRepository chamadoRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private EquipeRepository equipeRepository;

    private String adminToken;
    private String atendenteToken;
    private String tecnico1Token;
    private String tecnico2Token;
    private String solicitante1Token;
    private String solicitante2Token;

    private Usuario solicitante1;
    private Usuario solicitante2;
    private Usuario tecnico1;
    private Categoria categoria;

    @BeforeEach
    void setUp() throws Exception {
        notificacaoRepository.deleteAll();
        anexoRepository.deleteAll();
        historicoChamadoRepository.deleteAll();
        chamadoRepository.deleteAll();
        categoriaRepository.deleteAll();
        usuarioRepository.deleteAll();
        equipeRepository.deleteAll();

        Equipe equipe = equipeService.criar("Suporte N1", "Infraestrutura");
        categoria = categoriaService.criar("Hardware", equipe.getId());

        usuarioService.criar("Admin", "ADM001", "admin@uea.edu.br", "Admin@123",
                Papel.ADMIN, null, null, null, null, null);
        usuarioService.criar("Atendente", "ATD001", "atendente@uea.edu.br", "Atendente@123",
                Papel.ATENDENTE, null, null, null, null, "3100");
        tecnico1 = usuarioService.criar("Técnico 1", "TEC001", "tecnico1@uea.edu.br", "Tecnico@123",
                Papel.TECNICO, null, null, "Hardware", equipe.getId(), null);
        usuarioService.criar("Técnico 2", "TEC002", "tecnico2@uea.edu.br", "Tecnico@123",
                Papel.TECNICO, null, null, "Redes", equipe.getId(), null);
        solicitante1 = usuarioService.criar("Solicitante 1", "SOL001", "sol1@uea.edu.br", "Solicitante@123",
                Papel.SOLICITANTE, "Financeiro", null, null, null, null);
        solicitante2 = usuarioService.criar("Solicitante 2", "SOL002", "sol2@uea.edu.br", "Solicitante@123",
                Papel.SOLICITANTE, "RH", null, null, null, null);

        adminToken = autenticar("admin@uea.edu.br", "Admin@123");
        atendenteToken = autenticar("ATD001", "Atendente@123"); // Login por matrícula
        tecnico1Token = autenticar("tecnico1@uea.edu.br", "Tecnico@123");
        tecnico2Token = autenticar("tecnico2@uea.edu.br", "Tecnico@123");
        solicitante1Token = autenticar("sol1@uea.edu.br", "Solicitante@123");
        solicitante2Token = autenticar("sol2@uea.edu.br", "Solicitante@123");
    }

    @Test
    @DisplayName("401 Unauthorized: deve bloquear acessos sem token, com token inválido, senha incorreta ou usuário desativado")
    void deveRetornar401ParaCredenciaisInvalidasUsuarioDesativadoOuSemToken() throws Exception {
        // Sem token em rota protegida -> 401 JSON padronizado
        mockMvc.perform(get("/api/chamados"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.path").value("/api/chamados"));

        // Token malformado -> 401
        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token.invalido.aqui"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        // Senha incorreta -> 401
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin@uea.edu.br", "SenhaErrada"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        // Usuário desativado -> 401
        usuarioService.alterarStatus(solicitante2.getId(), false);
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("sol2@uea.edu.br", "Solicitante@123"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        // /api/auth/me com token válido -> 200
        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + atendenteToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.papel").value("ATENDENTE"))
                .andExpect(jsonPath("$.matricula").value("ATD001"));
    }

    @Test
    @DisplayName("403 Forbidden: deve aplicar estritamente a matriz RBAC por papel (SOLICITANTE, TECNICO, ATENDENTE, ADMIN)")
    void deveRetornar403QuandoPapelNaoPossuiPermissao() throws Exception {
        // SOLICITANTE não pode gerenciar categorias/equipes/usuários, consultar relatórios nem ver fila técnica
        mockMvc.perform(post("/api/categorias")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + solicitante1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CategoriaRequest("Invasão", null))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(post("/api/equipes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + solicitante1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new EquipeRequest("EqX", "TI"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/relatorios/indicadores")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + solicitante1Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/chamados/fila")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + solicitante1Token))
                .andExpect(status().isForbidden());

        // TECNICO não pode abrir chamado como solicitante, gerenciar categorias nem ver relatórios
        mockMvc.perform(post("/api/chamados")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tecnico1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AbrirChamadoRequest(
                                "Teste", "Desc", null, "TI", categoria.getId(), Prioridade.BAIXA
                        ))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/relatorios/indicadores")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tecnico1Token))
                .andExpect(status().isForbidden());

        // ATENDENTE não pode assumir chamado, gerenciar categorias nem consultar relatórios
        Chamado chamado = chamadoService.abrirComoSolicitante(
                solicitante1.getId(), "Erro impressora", "Papel atolado", null,
                "Financeiro", categoria.getId(), Prioridade.MEDIA
        );

        mockMvc.perform(patch("/api/chamados/{id}/assumir", chamado.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + atendenteToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/categorias")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + atendenteToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CategoriaRequest("NovaCat", null))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/relatorios/indicadores")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + atendenteToken))
                .andExpect(status().isForbidden());

        // ADMIN consegue gerenciar categorias/relatórios, mas não abre chamado na rota exclusiva de SOLICITANTE
        mockMvc.perform(get("/api/relatorios/indicadores")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/chamados")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AbrirChamadoRequest(
                                "Teste Admin", "Desc", null, "TI", categoria.getId(), Prioridade.BAIXA
                        ))))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("403 Forbidden: isolamento por posse — solicitante só acessa seus chamados e técnico só resolve o que assumiu")
    void deveGarantirIsolamentoDePosseParaSolicitanteETecnico() throws Exception {
        Chamado chamadoSol1 = chamadoService.abrirComoSolicitante(
                solicitante1.getId(), "Chamado Sol1", "Problema exclusivo 1", null,
                "Financeiro", categoria.getId(), Prioridade.ALTA
        );
        chamadoService.abrirComoSolicitante(
                solicitante2.getId(), "Chamado Sol2", "Problema exclusivo 2", null,
                "RH", categoria.getId(), Prioridade.BAIXA
        );

        // Solicitante 2 tenta detalhar chamado do Solicitante 1 -> 403
        mockMvc.perform(get("/api/chamados/{id}", chamadoSol1.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + solicitante2Token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        // Solicitante 2 lista GET /api/chamados e enxerga APENAS o seu próprio chamado
        mockMvc.perform(get("/api/chamados")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + solicitante2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].titulo").value("Chamado Sol2"));

        // Técnico 1 assume chamado; Técnico 2 tenta registrar solução -> 403
        chamadoService.assumirChamado(chamadoSol1.getId(), tecnico1.getId());
        mockMvc.perform(patch("/api/chamados/{id}/solucao", chamadoSol1.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tecnico2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RegistrarSolucaoRequest("Diag", "Solução"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    private String autenticar(String login, String senha) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(login, senha))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }
}
