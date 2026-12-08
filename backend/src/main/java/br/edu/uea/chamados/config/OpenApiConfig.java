package br.edu.uea.chamados.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    public static final String SECURITY_SCHEME_NAME = "bearerAuth";

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("API de Abertura e Acompanhamento de Chamados de Suporte de TI")
                        .version("1.0.0")
                        .description("""
                                API RESTful desenvolvida em Java 21 e Spring Boot para gestão completa de chamados de suporte de TI (UEA — Análise e Projeto de Sistemas).

                                **Principais recursos:**
                                - Máquina de estados: `ABERTO → EM_ATENDIMENTO → AGUARDANDO_CONFIRMACAO → CONCLUIDO` ou `REABERTO → EM_ATENDIMENTO`.
                                - Padrão Observer (`ApplicationEventPublisher` + `@EventListener`) gravando automaticamente `HistoricoChamado` e gerando `Notificacao`.
                                - Filtros dinâmicos com JPA `Specification` e paginação no banco (`page=0`, `size=20`).
                                - Autenticação stateless JWT (Bearer `HS256`) e RBAC: `ROLE_SOLICITANTE`, `ROLE_TECNICO`, `ROLE_ATENDENTE` e `ROLE_ADMIN`.

                                **Como testar no Swagger UI:**
                                1. Execute `POST /api/auth/login` com um dos usuários de teste (`admin@uea.edu.br / Admin@123`, `atendente@uea.edu.br / Atendente@123`, `tecnico1@uea.edu.br / Tecnico@123`, `solicitante1@uea.edu.br / Solicitante@123`).
                                2. Clique em **Authorize** e informe apenas o valor de `accessToken`.
                                """)
                        .contact(new Contact()
                                .name("Iranildo Jorge Andrade Nunes — UEA")
                                .email("admin@uea.edu.br"))
                        .license(new License()
                                .name("Projeto Acadêmico — Licenciatura em Computação (UEA)")))
                .addSecurityItem(new SecurityRequirement().addList(SECURITY_SCHEME_NAME))
                .components(new Components()
                        .addSecuritySchemes(SECURITY_SCHEME_NAME, new SecurityScheme()
                                .name(SECURITY_SCHEME_NAME)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Informe o token JWT retornado por POST /api/auth/login")));
    }
}
