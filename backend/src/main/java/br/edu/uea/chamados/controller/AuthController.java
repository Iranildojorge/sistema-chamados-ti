package br.edu.uea.chamados.controller;

import br.edu.uea.chamados.dto.auth.LoginRequest;
import br.edu.uea.chamados.dto.auth.LoginResponse;
import br.edu.uea.chamados.dto.auth.UsuarioAutenticadoResponse;
import br.edu.uea.chamados.security.CurrentUserProvider;
import br.edu.uea.chamados.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticação", description = "Emissão de token JWT (Bearer HS256) e perfil do usuário autenticado")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final CurrentUserProvider currentUserProvider;

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(summary = "Autenticar usuário e gerar token JWT",
            description = "Aceita e-mail ou matrícula e senha; retorna Bearer token HS256 com papel do usuário.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Autenticação realizada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados de login inválidos"),
            @ApiResponse(responseCode = "401", description = "Credenciais inválidas ou usuário desativado")
    })
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Consultar perfil autenticado",
            description = "Retorna os dados do usuário associado ao token JWT enviado.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Perfil retornado com sucesso"),
            @ApiResponse(responseCode = "401", description = "Token ausente, inválido ou expirado")
    })
    public ResponseEntity<UsuarioAutenticadoResponse> me() {
        return ResponseEntity.ok(authService.obterPerfilAtual(currentUserProvider.getCurrentUserId()));
    }
}
