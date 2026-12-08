import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { errorInterceptor } from '../../core/interceptors/error.interceptor';
import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent (US1)', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve validar campos obrigatórios antes de enviar ao backend', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.onSubmit();
    expect(component.form.invalid).toBe(true);
    httpMock.expectNone('/api/auth/login');
  });

  it('deve exibir erro 401 quando credenciais forem inválidas', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.form.setValue({ login: 'admin@uea.edu.br', senha: 'errada' });
    component.onSubmit();

    const req = httpMock.expectOne('/api/auth/login');
    req.flush(
      {
        timestamp: '2026-12-08T01:40:00',
        status: 401,
        error: 'Unauthorized',
        message: 'Credenciais inválidas.',
        path: '/api/auth/login',
        fieldErrors: [],
      },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(component.apiError()?.status).toBe(401);
    expect(component.apiError()?.message).toBe('Credenciais inválidas.');
    expect(component.submitting()).toBe(false);
  });

  it('deve redirecionar o usuário para a rota do papel após login bem-sucedido', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.form.setValue({ login: 'admin@uea.edu.br', senha: 'Admin@123' });
    component.onSubmit();

    const req = httpMock.expectOne('/api/auth/login');
    req.flush({
      accessToken: 'jwt-admin',
      tokenType: 'Bearer',
      expiresIn: 3600,
      usuarioId: '30000000-0000-0000-0000-000000000001',
      nome: 'Administrador TI',
      email: 'admin@uea.edu.br',
      matricula: 'ADM001',
      papel: 'ADMIN',
    });

    expect(navigateSpy).toHaveBeenCalledWith(['/admin/relatorios'], { replaceUrl: true });
  });
});
