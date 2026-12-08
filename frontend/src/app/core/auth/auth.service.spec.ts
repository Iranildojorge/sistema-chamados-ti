import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authGuard, roleGuard } from './auth.guards';
import { AuthService } from './auth.service';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { errorInterceptor } from '../interceptors/error.interceptor';
import { LoginResponse } from '../models/auth.model';
import { NormalizedHttpError } from '../models/common.model';

describe('AuthService, Interceptors e Guards (US1)', () => {
  let authService: AuthService;
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;

  const mockLoginResponse: LoginResponse = {
    accessToken: 'jwt-secret-memory-token',
    tokenType: 'Bearer',
    expiresIn: 3600,
    usuarioId: '30000000-0000-0000-0000-000000000005',
    nome: 'Maria Solicitante',
    email: 'solicitante1@uea.edu.br',
    matricula: 'SOL001',
    papel: 'SOLICITANTE',
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    authService = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('deve autenticar via POST /api/auth/login mantendo o JWT exclusivamente em memória', async () => {
    const loginPromise = firstValueFrom(
      authService.login({ login: 'solicitante1@uea.edu.br', senha: 'Solicitante@123' })
    );

    const req = httpMock.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush(mockLoginResponse);

    const result = await loginPromise;
    expect(result.accessToken).toBe('jwt-secret-memory-token');
    expect(authService.isAuthenticated()).toBe(true);
    expect(authService.accessToken()).toBe('jwt-secret-memory-token');
    expect(authService.currentRole()).toBe('SOLICITANTE');
    expect(authService.getHomeRoute()).toBe('/solicitante/chamados');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('deve anexar Authorization Bearer nas chamadas /api/* quando autenticado', async () => {
    const loginPromise = firstValueFrom(
      authService.login({ login: 'SOL001', senha: 'Solicitante@123' })
    );
    httpMock.expectOne('/api/auth/login').flush(mockLoginResponse);
    await loginPromise;

    const chamadosPromise = firstValueFrom(http.get('/api/chamados'));
    const req = httpMock.expectOne('/api/chamados');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-secret-memory-token');
    req.flush({ content: [] });
    await chamadosPromise;
  });

  it('deve limpar a sessão em memória e redirecionar para /login?expired=true em HTTP 401 autenticado', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const loginPromise = firstValueFrom(
      authService.login({ login: 'SOL001', senha: 'Solicitante@123' })
    );
    httpMock.expectOne('/api/auth/login').flush(mockLoginResponse);
    await loginPromise;
    authService.setUnreadNotificationsCount(4);

    const requestPromise = firstValueFrom(http.get('/api/chamados')).catch((e) => e as NormalizedHttpError);
    httpMock.expectOne('/api/chamados').flush(
      {
        timestamp: '2026-12-08T01:00:00',
        status: 401,
        error: 'Unauthorized',
        message: 'Token expirado.',
        path: '/api/chamados',
        fieldErrors: [],
      },
      { status: 401, statusText: 'Unauthorized' }
    );

    const error = (await requestPromise) as NormalizedHttpError;
    expect(error.isUnauthorized).toBe(true);
    expect(authService.isAuthenticated()).toBe(false);
    expect(authService.accessToken()).toBeNull();
    expect(authService.unreadNotificationsCount()).toBe(0);
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], {
      queryParams: { expired: 'true' },
      replaceUrl: true,
    });
  });

  it('deve normalizar erro 409 Conflict preservando a mensagem da API', async () => {
    const loginPromise = firstValueFrom(
      authService.login({ login: 'SOL001', senha: 'Solicitante@123' })
    );
    httpMock.expectOne('/api/auth/login').flush(mockLoginResponse);
    await loginPromise;

    const reqPromise = firstValueFrom(http.delete('/api/categorias/123')).catch(
      (e) => e as NormalizedHttpError
    );
    httpMock.expectOne('/api/categorias/123').flush(
      {
        timestamp: '2026-12-08T01:00:00',
        status: 409,
        error: 'Conflict',
        message: 'Categoria vinculada a chamados.',
        path: '/api/categorias/123',
        fieldErrors: [],
      },
      { status: 409, statusText: 'Conflict' }
    );

    const error = (await reqPromise) as NormalizedHttpError;
    expect(error.isConflict).toBe(true);
    expect(error.message).toBe('Categoria vinculada a chamados.');
  });

  it('deve bloquear rota protegida sem autenticação e redirecionar papel não autorizado para /acesso-negado', async () => {
    const unauthResult = TestBed.runInInjectionContext(() =>
      authGuard({} as never, {} as never)
    ) as UrlTree;
    expect(router.serializeUrl(unauthResult)).toBe('/login');

    const loginPromise = firstValueFrom(
      authService.login({ login: 'SOL001', senha: 'Solicitante@123' })
    );
    httpMock.expectOne('/api/auth/login').flush(mockLoginResponse);
    await loginPromise;

    const adminGuard = roleGuard(['ADMIN']);
    const forbiddenResult = TestBed.runInInjectionContext(() =>
      adminGuard({} as never, {} as never)
    ) as UrlTree;
    expect(router.serializeUrl(forbiddenResult)).toBe('/acesso-negado');

    const solicitanteGuard = roleGuard(['SOLICITANTE']);
    const allowedResult = TestBed.runInInjectionContext(() =>
      solicitanteGuard({} as never, {} as never)
    );
    expect(allowedResult).toBe(true);
  });

  it('deve limpar token e redirecionar para /login ao executar logout', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const loginPromise = firstValueFrom(
      authService.login({ login: 'SOL001', senha: 'Solicitante@123' })
    );
    httpMock.expectOne('/api/auth/login').flush(mockLoginResponse);
    await loginPromise;

    authService.logout();
    expect(authService.isAuthenticated()).toBe(false);
    expect(authService.accessToken()).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
  });
});
