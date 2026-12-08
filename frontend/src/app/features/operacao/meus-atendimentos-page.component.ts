import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ChamadoResumoResponse } from '../../core/models/chamado.model';
import { NormalizedHttpError, PageResponse, StatusChamado } from '../../core/models/common.model';
import { ChamadoApiService } from '../../core/services/chamado-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoadingStateComponent } from '../../shared/components/loading-state.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { PrioridadeBadgeComponent } from '../../shared/components/prioridade-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { normalizeHttpError } from '../../shared/utils/form-error-mapper';

@Component({
  selector: 'app-meus-atendimentos-page',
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
        <h1 class="page-title">Meus Atendimentos</h1>
        <p class="page-subtitle">Chamados atribuídos a você para diagnóstico, solução e acompanhamento</p>
      </div>
      <a class="btn btn-secondary" routerLink="/operacao/fila">Ir para Fila de Chamados</a>
    </div>

    <section class="card filter-card">
      <form [formGroup]="filtrosForm" (ngSubmit)="aplicarFiltros()" class="filter-bar">
        <div class="form-field">
          <label class="form-label" for="atd-termo">Buscar (título ou descrição)</label>
          <input
            id="atd-termo"
            type="text"
            class="form-control"
            formControlName="termo"
            placeholder="Palavra-chave"
          />
        </div>

        <div class="form-field">
          <label class="form-label" for="atd-status">Status</label>
          <select id="atd-status" class="form-control" formControlName="status">
            <option value="">Todos</option>
            <option value="EM_ATENDIMENTO">EM ATENDIMENTO</option>
            <option value="AGUARDANDO_CONFIRMACAO">AGUARDANDO CONFIRMAÇÃO</option>
            <option value="CONCLUIDO">CONCLUÍDO</option>
          </select>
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

    <app-error-banner [error]="apiError()" retryLabel="Tentar novamente" (retry)="carregar()" />

    @if (loading()) {
      <section class="card">
        <app-loading-state message="Carregando seus atendimentos..." />
      </section>
    } @else if (!apiError() && pagina(); as pageData) {
      @if (pageData.content.length === 0) {
        <app-empty-state
          title="Nenhum atendimento encontrado"
          description="Você não possui chamados vinculados para o filtro selecionado."
          actionLabel="Ver Fila de Chamados"
        />
      } @else {
        <section class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Protocolo</th>
                  <th>Título / Solicitante</th>
                  <th>Categoria</th>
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
                      <div class="chamado-meta">{{ chamado.solicitanteNome }} · {{ chamado.setor }}</div>
                    </td>
                    <td>{{ chamado.categoriaNome }}</td>
                    <td><app-prioridade-badge [prioridade]="chamado.prioridade" /></td>
                    <td><app-status-badge [status]="chamado.status" /></td>
                    <td>{{ chamado.dataAbertura | date: 'dd/MM/yyyy HH:mm' }}</td>
                    <td>
                      <div class="row-actions">
                        @if (chamado.status === 'EM_ATENDIMENTO') {
                          <a class="btn btn-primary btn-sm" [routerLink]="['/chamados', chamado.id]">
                            Registrar Solução
                          </a>
                        } @else {
                          <a class="btn btn-secondary btn-sm" [routerLink]="['/chamados', chamado.id]">
                            Detalhes
                          </a>
                        }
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

      .chamado-titulo {
        font-weight: 600;
      }

      .chamado-meta {
        font-size: 12px;
        color: var(--color-text-muted);
      }

      .row-actions {
        display: flex;
        gap: 6px;
      }

      .btn-sm {
        min-height: 30px;
        padding: 4px 10px;
        font-size: 12px;
      }
    `,
  ],
})
export class MeusAtendimentosPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly chamadoApi = inject(ChamadoApiService);

  readonly loading = signal(false);
  readonly apiError = signal<NormalizedHttpError | null>(null);
  readonly pagina = signal<PageResponse<ChamadoResumoResponse> | null>(null);
  readonly currentPage = signal(0);

  readonly filtrosForm = this.fb.nonNullable.group({
    termo: [''],
    status: ['' as StatusChamado | ''],
  });

  ngOnInit(): void {
    this.carregar();
  }

  aplicarFiltros(): void {
    this.currentPage.set(0);
    this.carregar();
  }

  limparFiltros(): void {
    this.filtrosForm.reset({ termo: '', status: '' });
    this.currentPage.set(0);
    this.carregar();
  }

  irParaPagina(page: number): void {
    this.currentPage.set(page);
    this.carregar();
  }

  carregar(): void {
    const tecnicoId = this.auth.currentUser()?.usuarioId;
    if (!tecnicoId) {
      return;
    }

    this.loading.set(true);
    this.apiError.set(null);

    const { termo, status } = this.filtrosForm.getRawValue();

    this.chamadoApi
      .listar({
        tecnicoId,
        termo: termo.trim() || null,
        status: status || null,
        page: this.currentPage(),
        size: 20,
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.pagina.set(res),
        error: (err: unknown) => this.apiError.set(normalizeHttpError(err)),
      });
  }
}
