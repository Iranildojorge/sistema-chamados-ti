import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginRequest, LoginResponse, SessaoUsuario, UsuarioAutenticadoResponse } from '../models/auth.model';
import { Papel } from '../models/common.model';

const HOME_ROUTES: Record<Papel, string> = {
  SOLICITANTE: '/solicitante/chamados',
  TECNICO: '/operacao/fila',
  ATENDENTE: '/operacao/fila',
  ADMIN: '/admin/relatorios',
};

const ROLE_LABELS: Record<Papel, string> = {
  SOLICITANTE: 'Solicitante',
  TECNICO: 'Técnico',
  ATENDENTE: 'Atendente',
  ADMIN: 'Administrador',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  // Armazenamento estritamente em memória (proibido localStorage/sessionStorage).
  private readonly sessaoSignal = signal<SessaoUsuario | null>(null);
  private readonly unreadNotificationsSignal = signal<number>(0);

  readonly sessao = this.sessaoSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.sessaoSignal() !== null);
  readonly accessToken = computed(() => this.sessaoSignal()?.accessToken ?? null);
  readonly currentUser = computed(() => this.sessaoSignal());
  readonly currentRole = computed<Papel | null>(() => this.sessaoSignal()?.papel ?? null);
  readonly unreadNotificationsCount = this.unreadNotificationsSignal.asReadonly();

  readonly currentRoleLabel = computed(() => {
    const papel = this.currentRole();
    return papel ? ROLE_LABELS[papel] : '';
  });

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', credentials).pipe(
      tap((response) => {
        this.sessaoSignal.set({
          accessToken: response.accessToken,
          tokenType: response.tokenType,
          expiresIn: response.expiresIn,
          usuarioId: response.usuarioId,
          nome: response.nome,
          email: response.email,
          matricula: response.matricula,
          papel: response.papel,
        });
      })
    );
  }

  carregarPerfilAtual(): Observable<UsuarioAutenticadoResponse> {
    return this.http.get<UsuarioAutenticadoResponse>('/api/auth/me');
  }

  setUnreadNotificationsCount(count: number): void {
    this.unreadNotificationsSignal.set(Math.max(0, count));
  }

  clearSession(): void {
    this.sessaoSignal.set(null);
    this.unreadNotificationsSignal.set(0);
  }

  logout(): void {
    this.clearSession();
    void this.router.navigate(['/login'], { replaceUrl: true });
  }

  expireSession(): void {
    const wasAuthenticated = this.isAuthenticated();
    this.clearSession();
    if (wasAuthenticated) {
      void this.router.navigate(['/login'], {
        queryParams: { expired: 'true' },
        replaceUrl: true,
      });
    }
  }

  getHomeRoute(): string {
    const papel = this.currentRole();
    return papel ? this.getHomeRouteByRole(papel) : '/login';
  }

  getHomeRouteByRole(papel: Papel): string {
    return HOME_ROUTES[papel];
  }

  hasAnyRole(allowedRoles: readonly Papel[]): boolean {
    const papel = this.currentRole();
    return papel !== null && allowedRoles.includes(papel);
  }
}
