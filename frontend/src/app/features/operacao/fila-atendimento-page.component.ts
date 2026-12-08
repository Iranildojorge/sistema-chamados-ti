import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { CategoriaResponse } from '../../core/models/categoria.model';
import { ChamadoResumoResponse } from '../../core/models/chamado.model';
import { NormalizedHttpError, PageResponse, Prioridade } from '../../core/models/common.model';
import { EquipeResponse } from '../../core/models/equipe.model';
import { CategoriaApiService } from '../../core/services/categoria-api.service';
import { ChamadoApiService } from '../../core/services/chamado-api.service';
import { EquipeApiService } from '../../core/services/equipe-api.service';
import { NotificacaoApiService } from '../../core/services/notificacao-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoadingStateComponent } from '../../shared/components/loading-state.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { PrioridadeBadgeComponent } from '../../shared/components/prioridade-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { normalizeHttpError } from '../../shared/utils/form-error-mapper';

@Component({
  selector: 'app-fila-atendimento-page',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    LoadingStateComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    PaginationComponent,
    StatusBadgeComponent,
    PrioridadeBadgeComponent,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Fila de Atendimento</h1>
        <p class="page-subtitle">
          Chamados ABERTOS e REABERTOS sem técnico responsável, ordenados por prioridade e abertura
        </p>
      </div>
      @if (auth.currentRole() === 'ATENDENTE') {
        <a class="btn btn-primary" routerLink="/operacao/balcao">+ Abrir no Balcão</a>
      }
      @if (auth.currentRole() === 'TECNICO') {
        <a class="btn btn-secondary" routerLink="/operacao/meus-atendimentos">Meus Atendimentos</a>
      }
    </div>

    <section class="card filter-card" aria-label="Filtros da fila">
      <form [formGroup]="filtrosForm" (ngSubmit)="aplicarFiltros()" class="filter-bar">
        <div class="form-field">
          <label class="form-label" for="fila-prioridade">Prioridade</label>
          <select id="fila-prioridade" class="form-control" formControlName="prioridade">
            <option value="">Todas</option>
            <option value="ALTA">ALTA</option>
            <option value="MEDIA">MEDIA</option>
            <option value="BAIXA">BAIXA</option>
          </select>
        </div>

        <div class="form-field">
          <label class="form-label" for="fila-categoria">Categoria</label>
          <select id="fila-categoria" class="form-control" formControlName="categoriaId">
            <option value="">Todas</option>
            @for (cat of categorias(); track cat.id) {
              <option [value]="cat.id">{{ cat.nome }}</option>
            }
          </select>
        </div>

        <div class="form-field">
          <label class="form-label" for="fila-equipe">Equipe</label>
          <select id="fila-equipe" class="form-control" formControlName="equipeId">
            <option value="">Todas</option>
            @for (eq of equipes(); track eq.id) {
              <option [value]="eq.id">{{ eq.nome }}</option>
            }
          </select>
        </div>

        <div class="form-field">
          <label class="form-label" for="fila-setor">Setor</label>
          <input
            id="fila-setor"
            type="text"
            class="form-control"
            formControlName="setor"
            placeholder="Filtrar por setor"
          />
        </div>

        <div class="filter-actions">
          <button type="submit" class="btn btn-primary" [disabled]="loading()">Filtrar</button>
          <button
            type="button"
            class="btn btn-secondary"
            [disabled]="loading()"
            (click)="limparFiltros()"
          >
            Limpar
          </button>
        </div>
      </form>
    </section>

    @if (feedbackChamado(); as assumido) {
      <div class="alert alert-success row-between" role="status">
        <span>
          Chamado <strong class="protocolo-code">{{ assumido.protocolo }}</strong> assumido com sucesso!
        </span>
        <a class="btn btn-primary btn-sm" [routerLink]="['/chamados', assumido.id]">
          Ir para Atendimento
        </a>
      </div>
    }

    <app-error-banner [error]="actionError()" />
    <app-error-banner [error]="apiError()" retryLabel="Recarregar fila" (retry)="carregarFila()" />

    @if (loading()) {
      <section class="card">
        <app-loading-state message="Carregando fila de chamados..." />
      </section>
    } @else if (!apiError() && pagina(); as pageData) {
      @if (pageData.content.length === 0) {
        <app-empty-state
          title="Nenhum chamado pendente na fila"
          description="Não há chamados ABERTOS ou REABERTOS aguardando atendimento para os filtros atuais."
          actionLabel="Atualizar fila"
          (action)="carregarFila()"
        />
      } @else {
        <section class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Protocolo</th>
                  <th>Título / Solicitante</th>
                  <th>Categoria / Equipe</th>
                  <th>Prioridade</th>
                  <th>Status</th>
                  <th>Abertura</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (chamado of pageData.content; track chamado.id) {
                  <tr>
                    <td>
                      <a [routerLink]="['/chamados', chamado.id]" class="protocolo-code">
                        {{ chamado.protocolo }}
                      </a>
                    </td>
                    <td>
                      <div class="chamado-titulo">{{ chamado.titulo }}</div>
                      <div class="chamado-meta">
                        {{ chamado.solicitanteNome }} · Setor: {{ chamado.setor }}
                      </div>
                    </td>
                    <td>
                      <div>{{ chamado.categoriaNome }}</div>
                      <div class="chamado-meta">{{ chamado.equipeNome || 'Sem equipe' }}</div>
                    </td>
                    <td><app-prioridade-badge [prioridade]="chamado.prioridade" /></td>
                    <td><app-status-badge [status]="chamado.status" /></td>
                    <td>{{ chamado.dataAbertura | date: 'dd/MM/yyyy HH:mm' }}</td>
                    <td>
                      <div class="row-actions">
                        @if (auth.currentRole() === 'TECNICO') {
                          <button
                            type="button"
                            class="btn btn-primary btn-sm"
                            [disabled]="assumingId() !== null"
                            (click)="assumirChamado(chamado)"
                          >
                            {{ assumingId() === chamado.id ? 'Assumindo...' : 'Assumir Chamado' }}
                          </button>
                        }

                        @if (auth.currentRole() === 'ATENDENTE' && chamado.status === 'ABERTO') {
                          <a
                            class="btn btn-secondary btn-sm"
                            [routerLink]="['/chamados', chamado.id]"
                            [queryParams]="{ acao: 'editar' }"
                          >
                            Editar
                          </a>
                          <a
                            class="btn btn-primary btn-sm"
                            [routerLink]="['/chamados', chamado.id]"
                            [queryParams]="{ acao: 'encaminhar' }"
                          >
                            Encaminhar
                          </a>
                        }

                        <a class="btn btn-secondary btn-sm" [routerLink]="['/chamados', chamado.id]">
                          Detalhes
                        </a>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [page]="pageData.page"
            [totalPages]="pageData.totalPages"
            [totalElements]="pageData.totalElements"
            [first]="pageData.first"
            [last]="pageData.last"
            (pageChange)="irParaPagina($event)"
          />
        </section>
      }
    }
  `,
  styles: [
    `
      .filter-card {
        margin-bottom: 16px;
        padding: 16px 20px;
      }

      .filter-card .form-field {
        margin-bottom: 0;
      }

      .row-between {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }

      .chamado-titulo {
        font-weight: 600;
        color: var(--color-text);
      }

      .chamado-meta {
        font-size: 12px;
        color: var(--color-text-muted);
      }

      .row-actions {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }

      .btn-sm {
        min-height: 30px;
        padding: 4px 10px;
        font-size: 12px;
      }
    `,
  ],
})
export class FilaAtendimentoPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly chamadoApi = inject(ChamadoApiService);
  private readonly categoriaApi = inject(CategoriaApiService);
  private readonly equipeApi = inject(EquipeApiService);
  private readonly notificacaoApi = inject(NotificacaoApiService);

  readonly loading = signal(false);
  readonly apiError = signal<NormalizedHttpError | null>(null);
  readonly actionError = signal<NormalizedHttpError | null>(null);
  readonly pagina = signal<PageResponse<ChamadoResumoResponse> | null>(null);
  readonly currentPage = signal(0);

  readonly categorias = signal<CategoriaResponse[]>([]);
  readonly equipes = signal<EquipeResponse[]>([]);
  readonly assumingId = signal<string | null>(null);
  readonly feedbackChamado = signal<{ id: string; protocolo: string } | null>(null);

  readonly filtrosForm = this.fb.nonNullable.group({
    prioridade: ['' as Prioridade | ''],
    categoriaId: [''],
    equipeId: [''],
    setor: [''],
  });

  ngOnInit(): void {
    this.categoriaApi.listar(false).subscribe({
      next: (list) => this.categorias.set(list),
      error: () => undefined,
    });
    this.equipeApi.listar(false).subscribe({
      next: (list) => this.equipes.set(list),
      error: () => undefined,
    });
    this.carregarFila();
  }

  aplicarFiltros(): void {
    this.currentPage.set(0);
    this.carregarFila();
  }

  limparFiltros(): void {
    this.filtrosForm.reset({
      prioridade: '',
      categoriaId: '',
      equipeId: '',
      setor: '',
    });
    this.currentPage.set(0);
    this.carregarFila();
  }

  irParaPagina(page: number): void {
    this.currentPage.set(page);
    this.carregarFila();
  }

  carregarFila(): void {
    this.loading.set(true);
    this.apiError.set(null);

    const { prioridade, categoriaId, equipeId, setor } = this.filtrosForm.getRawValue();

    this.chamadoApi
      .listarFila({
        prioridade: prioridade || null,
        categoriaId: categoriaId || null,
        equipeId: equipeId || null,
        setor: setor.trim() || null,
        page: this.currentPage(),
        size: 20,
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.pagina.set(res),
        error: (err: unknown) => this.apiError.set(normalizeHttpError(err)),
      });
  }

  assumirChamado(chamado: ChamadoResumoResponse): void {
    if (this.assumingId()) {
      return;
    }

    this.actionError.set(null);
    this.feedbackChamado.set(null);
    this.assumingId.set(chamado.id);

    this.chamadoApi
      .assumir(chamado.id)
      .pipe(finalize(() => this.assumingId.set(null)))
      .subscribe({
        next: (assumido) => {
          this.feedbackChamado.set({ id: assumido.id, protocolo: assumido.protocolo });
          this.notificacaoApi.atualizarContadorNaoLidas().subscribe({ error: () => undefined });
          this.carregarFila();
        },
        error: (err: unknown) => {
          const normalized = normalizeHttpError(err);
          this.actionError.set(normalized);
          if (normalized.isConflict) {
            this.carregarFila();
          }
        },
      });
  }
}
