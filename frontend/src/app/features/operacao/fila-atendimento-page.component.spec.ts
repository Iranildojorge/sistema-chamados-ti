import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { authInterceptor } from '../../core/interceptors/auth.interceptor';
import { errorInterceptor } from '../../core/interceptors/error.interceptor';
import { ChamadoDetalheResponse, ChamadoResumoResponse } from '../../core/models/chamado.model';
import { Papel } from '../../core/models/common.model';
import { ChamadoDetalhePageComponent } from '../chamados/chamado-detalhe-page.component';
import { AbrirBalcaoPageComponent } from './abrir-balcao-page.component';
import { EncaminharEditarChamadoComponent } from './encaminhar-editar-chamado.component';
import { FilaAtendimentoPageComponent } from './fila-atendimento-page.component';

describe('Operação Técnica e Balcão — Fila, Assunção 409, Solução e Encaminhamento (US3 & US4)', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;

  const paramMapSubject = new BehaviorSubject(convertToParamMap({ id: 'ch-50' }));
  const queryParamMapSubject = new BehaviorSubject(convertToParamMap({}));

  function autenticarComo(papel: Papel, usuarioId = 'user-1'): void {
    authService.login({ login: `${papel.toLowerCase()}@uea.edu.br`, senha: 'Password@123' }).subscribe();
    httpMock.expectOne('/api/auth/login').flush({
      accessToken: `jwt-${papel}`,
      tokenType: 'Bearer',
      expiresIn: 3600,
      usuarioId,
      nome: `Usuário ${papel}`,
      email: `${papel.toLowerCase()}@uea.edu.br`,
      matricula: `${papel.slice(0, 3)}001`,
      papel,
    });
  }

  const chamadoFilaMock: ChamadoResumoResponse = {
    id: 'ch-50',
    protocolo: 'CH-20261208-0050',
    titulo: 'Switch sem link',
    setor: 'Bloco C',
    prioridade: 'ALTA',
    status: 'ABERTO',
    dataAbertura: '2026-12-08T09:00:00',
    solicitanteId: 'sol-1',
    solicitanteNome: 'Maria Solicitante',
    tecnicoId: null,
    tecnicoNome: null,
    categoriaId: 'cat-1',
    categoriaNome: 'Redes',
    equipeId: 'eq-1',
    equipeNome: 'Redes',
  };

  const chamadoDetalheBase: ChamadoDetalheResponse = {
    ...chamadoFilaMock,
    descricao: 'Sem conectividade na sala 10',
    equipamento: 'Switch 24p',
    dataEncerramento: null,
    diagnostico: null,
    solucao: null,
    atendenteId: null,
    atendenteNome: null,
  };

  beforeEach(async () => {
    paramMapSubject.next(convertToParamMap({ id: 'ch-50' }));
    queryParamMapSubject.next(convertToParamMap({}));

    await TestBed.configureTestingModule({
      imports: [
        FilaAtendimentoPageComponent,
        ChamadoDetalhePageComponent,
        AbrirBalcaoPageComponent,
        EncaminharEditarChamadoComponent,
      ],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMapSubject.asObservable(),
            queryParamMap: queryParamMapSubject.asObservable(),
          },
        },
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve tratar conflito 409 ao assumir chamado na fila e recarregar a fila automaticamente', () => {
    autenticarComo('TECNICO', 'tec-1');

    const fixture = TestBed.createComponent(FilaAtendimentoPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('/api/categorias?apenasAtivas=false').flush([]);
    httpMock.expectOne('/api/equipes?apenasAtivas=false').flush([]);
    httpMock.expectOne('/api/chamados/fila?page=0&size=20').flush({
      content: [chamadoFilaMock],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });

    component.assumirChamado(chamadoFilaMock);

    const assumirReq = httpMock.expectOne('/api/chamados/ch-50/assumir');
    expect(assumirReq.request.method).toBe('PATCH');
    assumirReq.flush(
      {
        timestamp: '2026-12-08T10:15:00',
        status: 409,
        error: 'Conflict',
        message: 'Chamado já assumido pelo técnico João.',
        path: '/api/chamados/ch-50/assumir',
        fieldErrors: [],
      },
      { status: 409, statusText: 'Conflict' }
    );

    // Recarga automática após 409
    httpMock.expectOne('/api/chamados/fila?page=0&size=20').flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });

    expect(component.actionError()?.isConflict).toBe(true);
    expect(component.actionError()?.message).toBe('Chamado já assumido pelo técnico João.');
    expect(component.pagina()?.content.length).toBe(0);
  });

  it('deve exigir solução obrigatória antes de enviar e atualizar para AGUARDANDO_CONFIRMACAO', () => {
    autenticarComo('TECNICO', 'tec-1');

    const fixture = TestBed.createComponent(ChamadoDetalhePageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const emAtendimento: ChamadoDetalheResponse = {
      ...chamadoDetalheBase,
      status: 'EM_ATENDIMENTO',
      tecnicoId: 'tec-1',
      tecnicoNome: 'Usuário TECNICO',
    };

    httpMock.expectOne('/api/chamados/ch-50').flush(emAtendimento);
    httpMock.expectOne('/api/chamados/ch-50/historico').flush([]);
    httpMock.expectOne('/api/chamados/ch-50/anexos').flush([]);

    expect(component.podeRegistrarSolucao()).toBe(true);

    // Bloqueia sem solução
    component.solucaoForm.setValue({ diagnostico: 'Cabo rompido', solucao: '   ' });
    component.registrarSolucao();
    expect(component.solucaoForm.invalid).toBe(true);
    httpMock.expectNone('/api/chamados/ch-50/solucao');

    // Envia solução válida
    component.solucaoForm.setValue({
      diagnostico: 'Cabo rompido',
      solucao: 'Substituído cabo patch cord na porta 4.',
    });
    component.registrarSolucao();

    const solucaoReq = httpMock.expectOne('/api/chamados/ch-50/solucao');
    expect(solucaoReq.request.method).toBe('PATCH');
    expect(solucaoReq.request.body).toEqual({
      diagnostico: 'Cabo rompido',
      solucao: 'Substituído cabo patch cord na porta 4.',
    });
    solucaoReq.flush({
      ...emAtendimento,
      diagnostico: 'Cabo rompido',
      solucao: 'Substituído cabo patch cord na porta 4.',
      status: 'AGUARDANDO_CONFIRMACAO',
    });

    httpMock.expectOne('/api/chamados/ch-50/historico').flush([]);
    httpMock.expectOne('/api/chamados/ch-50/anexos').flush([]);
    httpMock
      .expectOne('/api/notificacoes?apenasNaoLidas=true&page=0&size=1')
      .flush({ content: [], page: 0, size: 1, totalElements: 0, totalPages: 0, first: true, last: true });

    expect(component.chamado()?.status).toBe('AGUARDANDO_CONFIRMACAO');
    expect(component.podeRegistrarSolucao()).toBe(false);
  });

  it('deve impedir seleção de solicitante inativo no balcão e abrir chamado para solicitante ativo', () => {
    autenticarComo('ATENDENTE', 'atd-1');

    const fixture = TestBed.createComponent(AbrirBalcaoPageComponent);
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

    component.buscaSolicitanteCtrl.setValue('SOL');
    component.buscarSolicitantes();

    httpMock.expectOne('/api/usuarios?page=0&size=20&termo=SOL').flush({
      content: [
        {
          id: 'sol-inativo',
          nome: 'Inativo',
          matricula: 'SOL999',
          email: 'inativo@uea.edu.br',
          papel: 'SOLICITANTE',
          ativo: false,
          setor: 'Arquivo',
          contato: null,
          especialidade: null,
          equipeId: null,
          equipeNome: null,
          ramal: null,
          criadoEm: '2026-12-08T00:00:00',
          atualizadoEm: '2026-12-08T00:00:00',
        },
        {
          id: 'sol-ativo',
          nome: 'Maria Solicitante',
          matricula: 'SOL001',
          email: 'sol1@uea.edu.br',
          papel: 'SOLICITANTE',
          ativo: true,
          setor: 'Financeiro',
          contato: null,
          especialidade: null,
          equipeId: null,
          equipeNome: null,
          ramal: null,
          criadoEm: '2026-12-08T00:00:00',
          atualizadoEm: '2026-12-08T00:00:00',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
      first: true,
      last: true,
    });

    const lista = component.solicitantesEncontrados();
    component.selecionarSolicitante(lista[0]);
    expect(component.selectedSolicitante()).toBeNull();

    component.selecionarSolicitante(lista[1]);
    expect(component.selectedSolicitante()?.id).toBe('sol-ativo');
    expect(component.form.controls.setor.value).toBe('Financeiro');

    component.form.patchValue({
      titulo: 'Teclado sem resposta',
      categoriaId: 'cat-1',
      prioridade: 'MEDIA',
      descricao: 'Atendimento via balcão.',
    });
    component.onSubmit();

    const postReq = httpMock.expectOne('/api/chamados/atendente');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body.solicitanteId).toBe('sol-ativo');
    postReq.flush({
      ...chamadoDetalheBase,
      id: 'ch-new',
      protocolo: 'CH-20261208-0090',
      solicitanteId: 'sol-ativo',
      solicitanteNome: 'Maria Solicitante',
    });

    expect(component.createdChamado()?.protocolo).toBe('CH-20261208-0090');
  });

  it('deve bloquear edição/encaminhamento fora de ABERTO e emitir conflito em 409', () => {
    autenticarComo('ATENDENTE', 'atd-1');

    const fixture = TestBed.createComponent(EncaminharEditarChamadoComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('chamado', chamadoDetalheBase);
    fixture.detectChanges();

    httpMock.expectOne('/api/categorias?apenasAtivas=true').flush([]);
    httpMock.expectOne('/api/equipes?apenasAtivas=true').flush([]);

    const conflictSpy = vi.fn();
    component.conflitoDetectado.subscribe(conflictSpy);

    component.encaminharForm.setValue({
      categoriaId: 'cat-1',
      prioridade: 'ALTA',
      equipeId: '',
      observacao: 'Urgente',
    });
    component.salvarEncaminhamento();

    const encReq = httpMock.expectOne('/api/chamados/ch-50/encaminhar');
    encReq.flush(
      {
        timestamp: '2026-12-08T10:20:00',
        status: 409,
        error: 'Conflict',
        message: 'Encaminhamento não permitido após início do atendimento.',
        path: '/api/chamados/ch-50/encaminhar',
        fieldErrors: [],
      },
      { status: 409, statusText: 'Conflict' }
    );

    expect(component.apiError()?.isConflict).toBe(true);
    expect(conflictSpy).toHaveBeenCalledTimes(1);

    fixture.componentRef.setInput('chamado', {
      ...chamadoDetalheBase,
      status: 'EM_ATENDIMENTO',
    });
    fixture.detectChanges();
    expect(component.isAberto()).toBe(false);
    expect(component.editarForm.disabled).toBe(true);
    expect(component.encaminharForm.disabled).toBe(true);
  });
});
