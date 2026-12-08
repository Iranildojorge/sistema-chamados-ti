import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { authInterceptor } from '../../core/interceptors/auth.interceptor';
import { errorInterceptor } from '../../core/interceptors/error.interceptor';
import { ChamadoDetalheResponse } from '../../core/models/chamado.model';
import { validateAttachmentFile } from '../../shared/utils/file-validator';
import { ChamadoDetalhePageComponent } from '../chamados/chamado-detalhe-page.component';
import { NotificacoesPageComponent } from '../notificacoes/notificacoes-page.component';
import { AbrirChamadoPageComponent } from './abrir-chamado-page.component';
import { MeusChamadosPageComponent } from './meus-chamados-page.component';

describe('Fluxo do Solicitante — Abertura, Anexos, Listagem, Confirmação/Reabertura e Notificações (US2)', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;

  const solicitanteId = '30000000-0000-0000-0000-000000000005';

  function autenticarSolicitante(): void {
    authService.login({ login: 'SOL001', senha: 'Solicitante@123' }).subscribe();
    httpMock.expectOne('/api/auth/login').flush({
      accessToken: 'jwt-solicitante',
      tokenType: 'Bearer',
      expiresIn: 3600,
      usuarioId: solicitanteId,
      nome: 'Maria Solicitante',
      email: 'solicitante1@uea.edu.br',
      matricula: 'SOL001',
      papel: 'SOLICITANTE',
    });
  }

  const paramMapSubject = new BehaviorSubject(convertToParamMap({ id: 'ch-99' }));

  beforeEach(async () => {
    paramMapSubject.next(convertToParamMap({ id: 'ch-99' }));
    await TestBed.configureTestingModule({
      imports: [
        AbrirChamadoPageComponent,
        MeusChamadosPageComponent,
        ChamadoDetalhePageComponent,
        NotificacoesPageComponent,
      ],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: paramMapSubject.asObservable() } },
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    autenticarSolicitante();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve validar extensões e tamanho máximo de 5 MB para anexos', () => {
    const validPng = new File(['png-bytes'], 'evidencia.png', { type: 'image/png' });
    expect(validateAttachmentFile(validPng).valid).toBe(true);

    const invalidExe = new File(['mz'], 'malware.exe', { type: 'application/x-msdownload' });
    expect(validateAttachmentFile(invalidExe).valid).toBe(false);

    const emptyFile = new File([], 'vazio.pdf', { type: 'application/pdf' });
    expect(validateAttachmentFile(emptyFile).valid).toBe(false);

    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.pdf', {
      type: 'application/pdf',
    });
    expect(validateAttachmentFile(oversized).valid).toBe(false);
  });

  it('deve bloquear envio de chamado com formulário inválido e preservar protocolo quando anexo falhar', () => {
    const fixture = TestBed.createComponent(AbrirChamadoPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('/api/categorias?apenasAtivas=true').flush([
      {
        id: 'cat-1',
        nome: 'Hardware',
        ativa: true,
        equipeResponsavelId: 'eq-1',
        equipeResponsavelNome: 'Suporte N1',
        criadoEm: '2026-12-08T00:00:00',
        atualizadoEm: '2026-12-08T00:00:00',
      },
    ]);

    component.onSubmit();
    expect(component.form.invalid).toBe(true);
    httpMock.expectNone('/api/chamados');

    component.form.setValue({
      titulo: 'Monitor não liga',
      categoriaId: 'cat-1',
      prioridade: 'ALTA',
      setor: 'Lab Redes',
      equipamento: 'Monitor Dell',
      descricao: 'Sem sinal de vídeo ao ligar.',
    });
    const anexo = new File(['conteudo'], 'foto.png', { type: 'image/png' });
    component.selectedFiles.set([anexo]);

    component.onSubmit();

    const createReq = httpMock.expectOne('/api/chamados');
    expect(createReq.request.method).toBe('POST');
    createReq.flush({
      id: 'ch-1',
      protocolo: 'CH-20261208-0001',
      titulo: 'Monitor não liga',
      descricao: 'Sem sinal de vídeo ao ligar.',
      equipamento: 'Monitor Dell',
      setor: 'Lab Redes',
      prioridade: 'ALTA',
      status: 'ABERTO',
      dataAbertura: '2026-12-08T10:00:00',
      dataEncerramento: null,
      diagnostico: null,
      solucao: null,
      solicitanteId,
      solicitanteNome: 'Maria Solicitante',
      tecnicoId: null,
      tecnicoNome: null,
      atendenteId: null,
      atendenteNome: null,
      categoriaId: 'cat-1',
      categoriaNome: 'Hardware',
      equipeId: 'eq-1',
      equipeNome: 'Suporte N1',
    });

    httpMock
      .expectOne('/api/notificacoes?apenasNaoLidas=true&page=0&size=1')
      .flush({ content: [], page: 0, size: 1, totalElements: 0, totalPages: 0, first: true, last: true });

    const uploadReq = httpMock.expectOne('/api/chamados/ch-1/anexos');
    expect(uploadReq.request.method).toBe('POST');
    uploadReq.flush(
      {
        timestamp: '2026-12-08T10:00:01',
        status: 400,
        error: 'Bad Request',
        message: 'Falha simulada no anexo.',
        path: '/api/chamados/ch-1/anexos',
        fieldErrors: [],
      },
      { status: 400, statusText: 'Bad Request' }
    );

    expect(component.createdChamado()?.protocolo).toBe('CH-20261208-0001');
    expect(component.failedAnexos().length).toBe(1);
    expect(component.failedAnexos()[0].fileName).toBe('foto.png');
  });

  it('deve filtrar chamados em MeusChamadosPageComponent e tratar estado vazio', () => {
    const fixture = TestBed.createComponent(MeusChamadosPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const initialReq = httpMock.expectOne('/api/chamados?page=0&size=20');
    initialReq.flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });

    component.filtrosForm.setValue({
      termo: 'impressora',
      protocolo: 'CH-20261208-0001',
      status: 'ABERTO',
      prioridade: 'ALTA',
    });
    component.aplicarFiltros();

    const filteredReq = httpMock.expectOne(
      '/api/chamados?page=0&size=20&status=ABERTO&prioridade=ALTA&protocolo=CH-20261208-0001&termo=impressora'
    );
    expect(filteredReq.request.method).toBe('GET');
    filteredReq.flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });

    expect(component.temFiltrosAtivos()).toBe(true);
    expect(component.pagina()?.content.length).toBe(0);
  });

  it('deve exigir motivo na reabertura e permitir confirmar ou reabrir chamado em AGUARDANDO_CONFIRMACAO', () => {
    const fixture = TestBed.createComponent(ChamadoDetalhePageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const baseDetalhe: ChamadoDetalheResponse = {
      id: 'ch-99',
      protocolo: 'CH-20261208-0099',
      titulo: 'Sem internet na sala 3',
      descricao: 'Cabo desconectado',
      equipamento: null,
      setor: 'Bloco B',
      prioridade: 'MEDIA',
      status: 'AGUARDANDO_CONFIRMACAO',
      dataAbertura: '2026-12-08T08:00:00',
      dataEncerramento: null,
      diagnostico: 'Porta switch desativada',
      solucao: 'Porta reativada',
      solicitanteId,
      solicitanteNome: 'Maria Solicitante',
      tecnicoId: 'tec-1',
      tecnicoNome: 'Carlos Técnico',
      atendenteId: null,
      atendenteNome: null,
      categoriaId: 'cat-2',
      categoriaNome: 'Redes',
      equipeId: 'eq-2',
      equipeNome: 'Redes',
    };

    httpMock.expectOne('/api/chamados/ch-99').flush(baseDetalhe);
    httpMock.expectOne('/api/chamados/ch-99/historico').flush([]);
    httpMock.expectOne('/api/chamados/ch-99/anexos').flush([]);

    expect(component.podeAvaliarSolucao()).toBe(true);

    // Tentativa de reabrir sem motivo é bloqueada no cliente
    component.reabrirChamado();
    expect(component.reabrirForm.invalid).toBe(true);
    httpMock.expectNone('/api/chamados/ch-99/reabrir');

    // Reabertura válida
    component.reabrirForm.setValue({ motivo: 'Conexão voltou a cair após 5 minutos.' });
    component.reabrirChamado();

    const reabrirReq = httpMock.expectOne('/api/chamados/ch-99/reabrir');
    expect(reabrirReq.request.method).toBe('PATCH');
    expect(reabrirReq.request.body).toEqual({ motivo: 'Conexão voltou a cair após 5 minutos.' });
    reabrirReq.flush({
      ...baseDetalhe,
      status: 'REABERTO',
      tecnicoId: null,
      tecnicoNome: null,
    });

    httpMock.expectOne('/api/chamados/ch-99/historico').flush([]);
    httpMock.expectOne('/api/chamados/ch-99/anexos').flush([]);
    httpMock
      .expectOne('/api/notificacoes?apenasNaoLidas=true&page=0&size=1')
      .flush({ content: [], page: 0, size: 1, totalElements: 1, totalPages: 1, first: true, last: true });

    expect(component.chamado()?.status).toBe('REABERTO');
    expect(component.podeAvaliarSolucao()).toBe(false);

    // Simular retorno para AGUARDANDO_CONFIRMACAO e confirmar resolução
    component.chamado.set(baseDetalhe);
    component.confirmarForm.setValue({ observacao: 'Tudo funcionando.' });
    component.confirmarSolucao();

    const confirmarReq = httpMock.expectOne('/api/chamados/ch-99/confirmar');
    expect(confirmarReq.request.method).toBe('PATCH');
    expect(confirmarReq.request.body).toEqual({ observacao: 'Tudo funcionando.' });
    confirmarReq.flush({
      ...baseDetalhe,
      status: 'CONCLUIDO',
      dataEncerramento: '2026-12-08T10:30:00',
    });

    httpMock.expectOne('/api/chamados/ch-99/historico').flush([]);
    httpMock.expectOne('/api/chamados/ch-99/anexos').flush([]);
    httpMock
      .expectOne('/api/notificacoes?apenasNaoLidas=true&page=0&size=1')
      .flush({ content: [], page: 0, size: 1, totalElements: 0, totalPages: 0, first: true, last: true });

    expect(component.chamado()?.status).toBe('CONCLUIDO');
  });

  it('deve atualizar contador de notificações ao marcar individual e todas como lidas', () => {
    const fixture = TestBed.createComponent(NotificacoesPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('/api/notificacoes?apenasNaoLidas=false&page=0&size=20').flush({
      content: [
        {
          id: 'n-1',
          chamadoId: 'ch-1',
          protocolo: 'CH-20261208-0001',
          mensagem: 'Chamado em atendimento',
          dataEnvio: '2026-12-08T10:00:00',
          lida: false,
        },
        {
          id: 'n-2',
          chamadoId: 'ch-2',
          protocolo: 'CH-20261208-0002',
          mensagem: 'Solução registrada',
          dataEnvio: '2026-12-08T10:05:00',
          lida: false,
        },
      ],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
      first: true,
      last: true,
    });
    httpMock
      .expectOne('/api/notificacoes?apenasNaoLidas=true&page=0&size=1')
      .flush({ content: [], page: 0, size: 1, totalElements: 2, totalPages: 2, first: true, last: false });

    expect(authService.unreadNotificationsCount()).toBe(2);

    const primeira = component.pagina()!.content[0];
    component.marcarLida(primeira);

    httpMock.expectOne('/api/notificacoes/n-1/lida').flush({ ...primeira, lida: true });
    httpMock.expectOne('/api/notificacoes?apenasNaoLidas=false&page=0&size=20').flush({
      content: [{ ...primeira, lida: true }],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
    expect(authService.unreadNotificationsCount()).toBe(1);

    component.marcarTodas();
    httpMock.expectOne('/api/notificacoes/marcar-todas-lidas').flush(null, { status: 204, statusText: 'No Content' });
    httpMock.expectOne('/api/notificacoes?apenasNaoLidas=false&page=0&size=20').flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });
    expect(authService.unreadNotificationsCount()).toBe(0);
  });
});
