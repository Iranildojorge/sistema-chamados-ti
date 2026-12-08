package br.edu.uea.chamados;

import br.edu.uea.chamados.dto.auth.LoginRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class ChamadosEndToEndTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Swagger/OpenAPI: /swagger-ui/index.html e /v3/api-docs devem responder 200 com bearerAuth e todos os endpoints")
    void deveExporSwaggerUiEDocumentacaoOpenApiComBearerJwt() throws Exception {
        mockMvc.perform(get("/swagger-ui/index.html"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Swagger UI")));

        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openapi").exists())
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.type").value("http"))
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"))
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.bearerFormat").value("JWT"))
                .andExpect(jsonPath("$.paths['/api/auth/login']").exists())
                .andExpect(jsonPath("$.paths['/api/chamados']").exists())
                .andExpect(jsonPath("$.paths['/api/chamados/fila']").exists())
                .andExpect(jsonPath("$.paths['/api/categorias']").exists())
                .andExpect(jsonPath("$.paths['/api/equipes']").exists())
                .andExpect(jsonPath("$.paths['/api/usuarios']").exists())
                .andExpect(jsonPath("$.paths['/api/notificacoes']").exists())
                .andExpect(jsonPath("$.paths['/api/relatorios/indicadores']").exists())
                .andExpect(jsonPath("$.paths['/api/relatorios/exportar']").exists());
    }

    @Test
    @DisplayName("Perfil dev + data.sql: deve autenticar os 4 papéis, exibir 6 chamados nos 5 estados, fila priorizada e indicadores exatos")
    void deveCarregarDadosIniciaisDoDataSqlEValidarFluxoDev() throws Exception {
        String adminToken = autenticar("admin@uea.edu.br", "Admin@123", "ADMIN");
        String atendenteToken = autenticar("atendente@uea.edu.br", "Atendente@123", "ATENDENTE");
        String tecnicoToken = autenticar("tecnico1@uea.edu.br", "Tecnico@123", "TECNICO");
        String solicitanteToken = autenticar("solicitante1@uea.edu.br", "Solicitante@123", "SOLICITANTE");

        // ADMIN enxerga todos os 6 chamados do data.sql
        mockMvc.perform(get("/api/chamados")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(6));

        // SOLICITANTE 1 enxerga apenas os seus 3 chamados
        mockMvc.perform(get("/api/chamados")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + solicitanteToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3));

        // TECNICO visualiza fila com 3 chamados disponíveis (2 ABERTO + 1 REABERTO sem técnico), ALTA antes de BAIXA
        mockMvc.perform(get("/api/chamados/fila")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tecnicoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content[0].prioridade").value("ALTA"))
                .andExpect(jsonPath("$.content[1].prioridade").value("ALTA"))
                .andExpect(jsonPath("$.content[2].prioridade").value("BAIXA"));

        // ATENDENTE consulta solicitantes para balcão (H7)
        mockMvc.perform(get("/api/usuarios")
                        .param("termo", "SOL001")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + atendenteToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].matricula").value("SOL001"));

        // ADMIN não pode excluir categoria 'Legado Desativado' vinculada ao chamado concluído (H11 -> 409)
        mockMvc.perform(delete("/api/categorias/20000000-0000-0000-0000-000000000005")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        // Indicadores gerenciais do data.sql (1 concluído de 09:00 a 11:30 = 150.0 min exatos)
        mockMvc.perform(get("/api/relatorios/indicadores")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalChamados").value(6))
                .andExpect(jsonPath("$.concluidos").value(1))
                .andExpect(jsonPath("$.pendentes").value(5))
                .andExpect(jsonPath("$.totalReaberturas").value(1))
                .andExpect(jsonPath("$.tempoMedioAtendimentoMinutos").value(150.0));
    }

    private String autenticar(String login, String senha, String papelEsperado) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(login, senha))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.papel").value(papelEsperado))
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }
}
