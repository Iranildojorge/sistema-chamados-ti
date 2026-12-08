package br.edu.uea.chamados.controller;

import br.edu.uea.chamados.domain.enums.Papel;
import br.edu.uea.chamados.domain.enums.Prioridade;
import br.edu.uea.chamados.domain.enums.StatusChamado;
import br.edu.uea.chamados.dto.admin.AtualizarStatusRequest;
import br.edu.uea.chamados.dto.admin.CategoriaRequest;
import br.edu.uea.chamados.dto.admin.CriarUsuarioRequest;
import br.edu.uea.chamados.dto.admin.EquipeRequest;
import br.edu.uea.chamados.dto.auth.LoginRequest;
import br.edu.uea.chamados.dto.chamado.AbrirChamadoAtendenteRequest;
import br.edu.uea.chamados.dto.chamado.AbrirChamadoRequest;
import br.edu.uea.chamados.dto.chamado.AtualizarChamadoRequest;
import br.edu.uea.chamados.dto.chamado.ConfirmarResolucaoRequest;
import br.edu.uea.chamados.dto.chamado.EncaminharChamadoRequest;
import br.edu.uea.chamados.dto.chamado.ReabrirChamadoRequest;
import br.edu.uea.chamados.dto.chamado.RegistrarSolucaoRequest;
import br.edu.uea.chamados.repository.AnexoRepository;
import br.edu.uea.chamados.repository.CategoriaRepository;
import br.edu.uea.chamados.repository.ChamadoRepository;
import br.edu.uea.chamados.repository.EquipeRepository;
import br.edu.uea.chamados.repository.HistoricoChamadoRepository;
import br.edu.uea.chamados.repository.NotificacaoRepository;
import br.edu.uea.chamados.repository.UsuarioRepository;
import br.edu.uea.chamados.service.UsuarioService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ChamadoControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UsuarioService usuarioService;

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
    private String solicitanteToken;
    private String tecnico1Token;
    private String tecnico2Token;
    private String atendenteToken;

    private UUID equipeN1Id;
    private UUID equipeRedesId;
    private UUID catHardwareId;
    private UUID catSemUsoId;

    @BeforeEach
    void setUp() throws Exception {
        notificacaoRepository.deleteAll();
        anexoRepository.deleteAll();
        historicoChamadoRepository.deleteAll();
        chamadoRepository.deleteAll();
        categoriaRepository.deleteAll();
        usuarioRepository.deleteAll();
        equipeRepository.deleteAll();

        usuarioService.criar(
                "Admin Bootstrap", "ADM300", "admin300@uea.edu.br", "Admin@123",
                Papel.ADMIN, null, null, null, null, null
        );
        adminToken = autenticar("admin300@uea.edu.br", "Admin@123");

        equipeN1Id = criarEquipe("Suporte N1", "Infraestrutura");
        equipeRedesId = criarEquipe("Redes", "Conectividade");

        catHardwareId = criarCategoria("Hardware", equipeN1Id);
        catSemUsoId = criarCategoria("Telefonia", equipeN1Id);

        criarUsuario(new CriarUsuarioRequest(
                "Maria Solicitante", "SOL301", "maria301@uea.edu.br", "Senha@123",
                Papel.SOLICITANTE, "Financeiro", "92991112222", null, null, null
        ));
        criarUsuario(new CriarUsuarioRequest(
                "Carlos Técnico", "TEC301", "carlos301@uea.edu.br", "Senha@123",
                Papel.TECNICO, null, null, "Hardware", equipeN1Id, null
        ));
        criarUsuario(new CriarUsuarioRequest(
                "Joana Técnica", "TEC302", "joana302@uea.edu.br", "Senha@123",
                Papel.TECNICO, null, null, "Redes", equipeRedesId, null
        ));
        criarUsuario(new CriarUsuarioRequest(
                "Ana Atendente", "ATD301", "ana301@uea.edu.br", "Senha@123",
                Papel.ATENDENTE, null, null, null, null, "3100"
        ));

        solicitanteToken = autenticar("maria301@uea.edu.br", "Senha@123");
        tecnico1Token = autenticar("carlos301@uea.edu.br", "Senha@123");
        tecnico2Token = autenticar("joana302@uea.edu.br", "Senha@123");
        atendenteToken = autenticar("ana301@uea.edu.br", "Senha@123");
    }

    @Test
    @DisplayName("Deve executar fluxo completo REST autenticado via JWT em /api/chamados, anexos, notificações e relatórios")
    void deveExecutarFluxoCompletoRestChamadosAnexosNotificacoesERelatorios() throws Exception {
        // 1. Solicitante abre chamado (201)
        AbrirChamadoRequest abrirReq = new AbrirChamadoRequest(
                "Notebook lento", "Demora 10 minutos para iniciar", "NB-FIN-10",
                "Financeiro", catHardwareId, Prioridade.ALTA
        );
        MvcResult abrirResult = mockMvc.perform(post("/api/chamados")
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(abrirReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("ABERTO"))
                .andExpect(jsonPath("$.prioridade").value("ALTA"))
                .andExpect(jsonPath("$.categoriaNome").value("Hardware"))
                .andReturn();

        JsonNode chamadoJson = objectMapper.readTree(abrirResult.getResponse().getContentAsString());
        UUID chamadoId = UUID.fromString(chamadoJson.get("id").asText());
        String protocolo = chamadoJson.get("protocolo").asText();

        // 2. Upload, listagem e download de anexo
        MockMultipartFile file = new MockMultipartFile(
                "file", "evidencia.txt", MediaType.TEXT_PLAIN_VALUE, "log-de-erro".getBytes(StandardCharsets.UTF_8)
        );
        MvcResult anexoResult = mockMvc.perform(multipart("/api/chamados/{id}/anexos", chamadoId)
                        .file(file)
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nomeArquivo").value("evidencia.txt"))
                .andReturn();
        UUID anexoId = UUID.fromString(objectMapper.readTree(anexoResult.getResponse().getContentAsString()).get("id").asText());

        mockMvc.perform(get("/api/chamados/{id}/anexos", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(get("/api/chamados/{id}/anexos/{anexoId}/download", chamadoId, anexoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken)))
                .andExpect(status().isOk())
                .andExpect(content().bytes("log-de-erro".getBytes(StandardCharsets.UTF_8)));

        // 3. Atendente atualiza dados e encaminha enquanto ABERTO
        mockMvc.perform(put("/api/chamados/{id}", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(atendenteToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AtualizarChamadoRequest("Notebook muito lento", null, null, null, null, null)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Notebook muito lento"));

        mockMvc.perform(patch("/api/chamados/{id}/encaminhar", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(atendenteToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new EncaminharChamadoRequest(catHardwareId, Prioridade.ALTA, equipeN1Id, "Urgente")
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.equipeNome").value("Suporte N1"));

        // 4. Técnico assume -> EM_ATENDIMENTO; 2º técnico recebe 409 Conflict
        mockMvc.perform(patch("/api/chamados/{id}/assumir", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(tecnico1Token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EM_ATENDIMENTO"))
                .andExpect(jsonPath("$.tecnicoNome").value("Carlos Técnico"));

        mockMvc.perform(patch("/api/chamados/{id}/assumir", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(tecnico2Token)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message", containsString("já assumido")));

        // 5. Técnico registra solução -> AGUARDANDO_CONFIRMACAO
        mockMvc.perform(patch("/api/chamados/{id}/solucao", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(tecnico1Token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegistrarSolucaoRequest("SSD com 99% uso", "Substituído SSD e reinstalado SO.")
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AGUARDANDO_CONFIRMACAO"));

        // 6. Solicitante reabre -> REABERTO; Técnico 2 assume e soluciona; Solicitante confirma -> CONCLUIDO
        mockMvc.perform(patch("/api/chamados/{id}/reabrir", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReabrirChamadoRequest("Sistema ainda trava."))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REABERTO"))
                .andExpect(jsonPath("$.tecnicoId").isEmpty());

        mockMvc.perform(patch("/api/chamados/{id}/assumir", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(tecnico2Token)))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/chamados/{id}/solucao", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(tecnico2Token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegistrarSolucaoRequest("RAM defeituosa", "Trocado pente de memória.")
                        )))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/chamados/{id}/confirmar", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ConfirmarResolucaoRequest("Tudo certo!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONCLUIDO"))
                .andExpect(jsonPath("$.dataEncerramento").isNotEmpty());

        // 7. Consulta por protocolo e histórico completo
        mockMvc.perform(get("/api/chamados/protocolo/{protocolo}", protocolo)
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(chamadoId.toString()));

        mockMvc.perform(get("/api/chamados/{id}/historico", chamadoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(10)));

        // 8. Notificações do solicitante: listar e marcar como lida
        MvcResult notifRes = mockMvc.perform(get("/api/notificacoes")
                        .param("apenasNaoLidas", "true")
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(4))
                .andReturn();
        UUID notifId = UUID.fromString(
                objectMapper.readTree(notifRes.getResponse().getContentAsString()).get("content").get(0).get("id").asText()
        );

        mockMvc.perform(patch("/api/notificacoes/{id}/lida", notifId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lida").value(true));

        mockMvc.perform(patch("/api/notificacoes/marcar-todas-lidas")
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken)))
                .andExpect(status().isNoContent());

        // 9. Relatórios (ADMIN): indicadores + exportação PDF e CSV
        mockMvc.perform(get("/api/relatorios/indicadores")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalChamados").value(1))
                .andExpect(jsonPath("$.concluidos").value(1))
                .andExpect(jsonPath("$.pendentes").value(0))
                .andExpect(jsonPath("$.totalReaberturas").value(1))
                .andExpect(jsonPath("$.taxaReaberturaPercentual").value(100.0));

        MvcResult pdfRes = mockMvc.perform(get("/api/relatorios/exportar")
                        .param("formato", "PDF")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andReturn();
        assertThat(new String(pdfRes.getResponse().getContentAsByteArray(), 0, 5, StandardCharsets.US_ASCII))
                .isEqualTo("%PDF-");

        mockMvc.perform(get("/api/relatorios/exportar")
                        .param("formato", "CSV")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString(protocolo)));
    }

    @Test
    @DisplayName("Deve aplicar filtros dinâmicos via Specification, paginação padrão (page=0, size=20), ordenação da fila e erros 400/404/409")
    void deveAplicarFiltrosDinamicosPaginacaoOrdenacaoFilaEErrosPadronizados() throws Exception {
        mockMvc.perform(post("/api/chamados/atendente")
                        .header(HttpHeaders.AUTHORIZATION, bearer(atendenteToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AbrirChamadoAtendenteRequest(
                                null, "SOL301", "Cabo solto", "Mouse desconectando", null,
                                "Financeiro", catHardwareId, Prioridade.BAIXA
                        ))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/chamados")
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AbrirChamadoRequest(
                                "ERP fora do ar", "Erro 500 geral", null,
                                "Diretoria", catHardwareId, Prioridade.ALTA
                        ))))
                .andExpect(status().isCreated());

        // Fila técnica ordenada: ALTA primeiro, depois BAIXA, com paginação default (page=0, size=20)
        mockMvc.perform(get("/api/chamados/fila")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tecnico1Token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].prioridade").value("ALTA"))
                .andExpect(jsonPath("$.content[1].prioridade").value("BAIXA"));

        // Filtros dinâmicos combinados: status + prioridade + setor + categoriaId + período
        LocalDateTime inicio = LocalDateTime.now().minusHours(1);
        LocalDateTime fim = LocalDateTime.now().plusHours(1);
        mockMvc.perform(get("/api/chamados")
                        .param("status", StatusChamado.ABERTO.name())
                        .param("prioridade", Prioridade.ALTA.name())
                        .param("setor", "Diretoria")
                        .param("categoriaId", catHardwareId.toString())
                        .param("dataInicio", inicio.toString())
                        .param("dataFim", fim.toString())
                        .header(HttpHeaders.AUTHORIZATION, bearer(tecnico1Token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].titulo").value("ERP fora do ar"));

        // 400 Bad Request: Bean Validation com fieldErrors
        mockMvc.perform(post("/api/chamados")
                        .header(HttpHeaders.AUTHORIZATION, bearer(solicitanteToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AbrirChamadoRequest(
                                "", "", null, "", null, null
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors").isNotEmpty());

        // 400 Bad Request: intervalo de datas invertido
        mockMvc.perform(get("/api/chamados")
                        .param("dataInicio", fim.toString())
                        .param("dataFim", inicio.toString())
                        .header(HttpHeaders.AUTHORIZATION, bearer(tecnico1Token)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // 404 Not Found: chamado inexistente
        mockMvc.perform(get("/api/chamados/{id}", UUID.randomUUID())
                        .header(HttpHeaders.AUTHORIZATION, bearer(tecnico1Token)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        // 409 Conflict: exclusão de categoria vinculada bloqueada; desativação permitida; categoria sem uso excluída (204)
        mockMvc.perform(delete("/api/categorias/{id}", catHardwareId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        mockMvc.perform(patch("/api/categorias/{id}/desativar", catHardwareId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ativa").value(false));

        mockMvc.perform(delete("/api/categorias/{id}", catSemUsoId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isNoContent());

        mockMvc.perform(patch("/api/equipes/{id}/status", equipeRedesId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AtualizarStatusRequest(false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ativa").value(false));

        mockMvc.perform(get("/api/usuarios")
                        .header(HttpHeaders.AUTHORIZATION, bearer(atendenteToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].papel").value("SOLICITANTE"));
    }

    private String autenticar(String login, String senha) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(login, senha))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }

    private UUID criarEquipe(String nome, String setor) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/equipes")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new EquipeRequest(nome, setor))))
                .andExpect(status().isCreated())
                .andReturn();
        return UUID.fromString(objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asText());
    }

    private UUID criarCategoria(String nome, UUID equipeId) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/categorias")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CategoriaRequest(nome, equipeId))))
                .andExpect(status().isCreated())
                .andReturn();
        return UUID.fromString(objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asText());
    }

    private UUID criarUsuario(CriarUsuarioRequest request) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/usuarios")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andReturn();
        return UUID.fromString(objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asText());
    }
}
