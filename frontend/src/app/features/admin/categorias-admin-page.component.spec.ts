import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { authInterceptor } from '../../core/interceptors/auth.interceptor';
import { errorInterceptor } from '../../core/interceptors/error.interceptor';
import { CategoriaResponse } from '../../core/models/admin.model';
import { CategoriasAdminPageComponent } from './categorias-admin-page.component';
import { RelatoriosAdminPageComponent } from './relatorios-admin-page.component';
import { UsuariosAdminPageComponent } from './usuarios-admin-page.component';

describe('Administração — Proteção 409 Categorias, Campos Condicionais e Relatórios (US5)', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        CategoriasAdminPageComponent,
        UsuariosAdminPageComponent,
        RelatoriosAdminPageComponent,
      ],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);

    authService.login({ login: 'admin@uea.edu.br', senha: 'Admin@123' }).subscribe();
    httpMock.expectOne('/api/auth/login').flush({
      accessToken: 'jwt-admin',
      tokenType: 'Bearer',
      expiresIn: 3600,
      usuarioId: 'adm-1',
      nome: 'Administrador TI',
      email: 'admin@uea.edu.br',
      matricula: 'ADM001',
      papel: 'ADMIN',
    });
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve tratar 409 na exclusão de categoria vinculada e oferecer desativação imediata', () => {
    const fixture = TestBed.createComponent(CategoriasAdminPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const hardware: CategoriaResponse = {
      id: 'cat-hw',
      nome: 'Hardware',
      ativa: true,
      equipeResponsavelId: 'eq-1',
      equipeResponsavelNome: 'Suporte N1',
      criadoEm: '2026-12-08T00:00:00',
      atualizadoEm: '2026-12-08T00:00:00',
    };

    httpMock.expectOne('/api/equipes?apenasAtivas=true').flush([]);
    httpMock.expectOne('/api/categorias?apenasAtivas=false').flush([hardware]);

    component.solicitarExclusao(hardware);
    expect(component.pendingDelete()?.id).toBe('cat-hw');

    component.confirmarExclusao();
    const deleteReq = httpMock.expectOne('/api/categorias/cat-hw');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(
      {
        timestamp: '2026-12-08T10:30:00',
        status: 409,
        error: 'Conflict',
        message: 'Não é possível excluir a categoria Hardware pois existem chamados vinculados.',
        path: '/api/categorias/cat-hw',
        fieldErrors: [],
      },
      { status: 409, statusText: 'Conflict' }
    );

    expect(component.conflictCategoria()?.categoria.id).toBe('cat-hw');
    expect(component.conflictCategoria()?.message).toContain('existem chamados vinculados');

    // Aciona ação direta "Desativar Categoria"
    component.desativarCategoriaConflito(hardware);
    const desativarReq = httpMock.expectOne('/api/categorias/cat-hw/desativar');
    expect(desativarReq.request.method).toBe('PATCH');
    desativarReq.flush({ ...hardware, ativa: false });

    httpMock.expectOne('/api/equipes?apenasAtivas=true').flush([]);
    httpMock.expectOne('/api/categorias?apenasAtivas=false').flush([{ ...hardware, ativa: false }]);

    expect(component.conflictCategoria()).toBeNull();
    expect(component.categorias()[0].ativa).toBe(false);
  });

  it('deve validar campos condicionais por papel em UsuariosAdminPageComponent e preservar formulário em 409', () => {
    const fixture = TestBed.createComponent(UsuariosAdminPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('/api/equipes?apenasAtivas=true').flush([
      {
        id: 'eq-1',
        nome: 'Suporte N1',
        setor: 'Infra',
        ativa: true,
        criadoEm: '2026-12-08T00:00:00',
        atualizadoEm: '2026-12-08T00:00:00',
      },
    ]);
    httpMock.expectOne('/api/usuarios?page=0&size=20').flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });

    // SOLICITANTE exige setor
    component.form.patchValue({
      nome: 'João Silva',
      matricula: 'SOL010',
      email: 'joao@uea.edu.br',
      senha: 'Password@123',
      papel: 'SOLICITANTE',
      setor: '',
    });
    expect(component.form.controls.setor.hasError('required')).toBe(true);

    // TECNICO exige especialidade e equipeId, não exige setor
    component.form.controls.papel.setValue('TECNICO');
    expect(component.form.controls.setor.hasError('required')).toBe(false);
    expect(component.form.controls.especialidade.hasError('required')).toBe(true);
    expect(component.form.controls.equipeId.hasError('required')).toBe(true);

    component.form.patchValue({
      especialidade: 'Redes',
      equipeId: 'eq-1',
    });
    expect(component.form.valid).toBe(true);

    component.salvar();
    const createReq = httpMock.expectOne('/api/usuarios');
    createReq.flush(
      {
        timestamp: '2026-12-08T10:31:00',
        status: 409,
        error: 'Conflict',
        message: 'A matrícula informada já está em uso.',
        path: '/api/usuarios',
        fieldErrors: [],
      },
      { status: 409, statusText: 'Conflict' }
    );

    expect(component.actionError()?.isConflict).toBe(true);
    expect(component.form.controls.nome.value).toBe('João Silva');
  });

  it('deve bloquear período invertido dataInicio > dataFim antes de consultar ou exportar relatórios', () => {
    const fixture = TestBed.createComponent(RelatoriosAdminPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('/api/categorias?apenasAtivas=false').flush([]);
    httpMock.expectOne('/api/equipes?apenasAtivas=false').flush([]);
    httpMock.expectOne('/api/relatorios/indicadores').flush({
      totalChamados: 0,
      concluidos: 0,
      pendentes: 0,
      totalReaberturas: 0,
      taxaReaberturaPercentual: 0,
      tempoMedioAtendimentoMinutos: 0,
      porStatus: {},
      porPrioridade: {},
      porCategoria: {},
      porEquipe: {},
    });

    component.filtrosForm.patchValue({
      dataInicio: '2026-12-10',
      dataFim: '2026-12-01',
    });

    component.aplicarFiltros();
    expect(component.periodoValido()).toBe(false);
    expect(component.periodoInvalidoError()).toContain('data inicial');
    httpMock.expectNone('/api/relatorios/indicadores');

    component.exportar('PDF');
    httpMock.expectNone('/api/relatorios/exportar');
  });
});
