import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ChamadoResumoResponse } from '../../core/models/chamado.model';
import {
  NormalizedHttpError,
  PageResponse,
  Prioridade,
  StatusChamado,
} from '../../core/models/common.model';
import { ChamadoApiService } from '../../core/services/chamado-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoadingStateComponent } from '../../shared/components/loading-state.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { PrioridadeBadgeComponent } from '../../shared/components/prioridade-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { normalizeHttpError } from '../../shared/utils/form-error-mapper';

@Component({
  selector: 'app-meus-chamados-page',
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
        <h1 class="page-title">Meus Chamados</h1>
        <p class="page-subtitle">Acompanhe solicitações abertas, em atendimento e concluídas</p>
      </div>
      <a class="btn btn-primary" routerLink="/solicitante/novo-chamado">+ Novo Chamado</a>
    </div>

    <section class="card filter-card" aria-label="Filtros de chamados">
      <form [formGroup]="filtrosForm" (ngSubmit)="aplicarFiltros()" class="filter-bar">
        <div class="form-field">
          <label class="form-label" for="filtro-termo">Buscar (título ou descrição)</label>
          <input
            id="filtro-termo"
            type="text"
            class="form-control"
            formControlName="termo"
            placeholder="Ex.: impressora, VPN, monitor..."
          />
        </div>

        <div class="form-field">
          <label class="form-label" for="filtro-protocolo">Protocolo</label>
          <input
            id="filtro-protocolo"
            type="text"
            class="form-control"
            formControlName="protocolo"
            placeholder="Ex.: CH-20261208-0001"
          />
        </div>

        <div class="form-field">
          <label class="form-label" for="filtro-status">Status</label>
          <select id="filtro-status" class="form-control" formControlName="status">
            <option value="">Todos os status</option>
            <option value="ABERTO">ABERTO</option>
            <option value="EM_ATENDIMENTO">EM ATENDIMENTO</option>
            <option value="AGUARDANDO_CONFIRMACAO">AGUARDANDO CONFIRMAÇÃO</option>
            <option value="REABERTO">REABERTO</option>
            <option value="CONCLUIDO">CONCLUÍDO</option>
          </select>
        </div>

        <div class="form-field">
          <label class="form-label" for="filtro-prioridade">Prioridade</label>
          <select id="filtro-prioridade" class="form-control" formControlName="prioridade">
            <option value="">Todas as prioridades</option>
            <option value="ALTA">ALTA</option>
            <option value="MEDIA">MEDIA</option>
            <option value="BAIXA">BAIXA</option>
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
        <app-loading-state message="Carregando seus chamados..." />
      </section>
    } @else if (!apiError() && pagina(); as pageData) {
      @if (pageData.content.length === 0) {
        <app-empty-state
          [title]="temFiltrosAtivos() ? 'Nenhum chamado encontrado' : 'Você ainda não possui chamados'"
          [description]="
            temFiltrosAtivos()
              ? 'Nenhum chamado corresponde aos filtros informados. Tente ajustar ou limpar a busca.'
              : 'Abra seu primeiro chamado de suporte de TI para acompanhar o atendimento.'
          "
          [actionLabel]="temFiltrosAtivos() ? 'Limpar filtros' : 'Abrir Novo Chamado'"
          (action)="acaoEstadoVazio()"
        />
      } @else {
        <section class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Protocolo</th>
                  <th>Título / Setor</th>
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
                      <div class="chamado-meta">
                        Setor: {{ chamado.setor }}
                        @if (chamado.tecnicoNome) {
                          <span>· Técnico: {{ chamado.tecnicoNome }}</span>
                        }
                      </div>
                    </td>
                    <td>{{ chamado.categoriaNome }}</td>
                    <td><app-prioridade-badge [prioridade]="chamado.prioridade" /></td>
                    <td><app-status-badge [status]="chamado.status" /></td>
                    <td>{{ chamado.dataAbertura | date: 'dd/MM/yyyy HH:mm' }}</td>
                    <td>
                      <div class="row-actions">
                        <a class="btn btn-secondary btn-sm" [routerLink]="['/chamados', chamado.id]">
                          Detalhes
                        </a>
                        @if (chamado.status === 'AGUARDANDO_CONFIRMACAO') {
                          <a class="btn btn-primary btn-sm" [routerLink]="['/chamados', chamado.id]">
                            Avaliar Solução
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
export class MeusChamadosPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly chamadoApi = inject(ChamadoApiService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly apiError = signal<NormalizedHttpError | null>(null);
  readonly pagina = signal<PageResponse<ChamadoResumoResponse> | null>(null);
  readonly currentPage = signal(0);

  readonly filtrosForm = this.fb.nonNullable.group({
    termo: [''],
    protocolo: [''],
    status: ['' as StatusChamado | ''],
    prioridade: ['' as Prioridade | ''],
  });

  readonly temFiltrosAtivos = computed(() => {
    const v = this.filtrosForm.getRawValue();
    return Boolean(v.termo.trim() || v.protocolo.trim() || v.status || v.prioridade);
  });

  ngOnInit(): void {
    this.carregar();
  }

  aplicarFiltros(): void {
    this.currentPage.set(0);
    this.carregar();
  }

  limparFiltros(): void {
    this.filtrosForm.reset({
      termo: '',
      protocolo: '',
      status: '',
      prioridade: '',
    });
    this.currentPage.set(0);
    this.carregar();
  }

  irParaPagina(page: number): void {
    this.currentPage.set(page);
    this.carregar();
  }

  acaoEstadoVazio(): void {
    if (this.temFiltrosAtivos()) {
      this.limparFiltros();
      return;
    }
    void this.router.navigate(['/solicitante/novo-chamado']);
  }

  carregar(): void {
    this.loading.set(true);
    this.apiError.set(null);

    const { termo, protocolo, status, prioridade } = this.filtrosForm.getRawValue();

    this.chamadoApi
      .listar({
        termo: termo.trim() || null,
        protocolo: protocolo.trim() || null,
        status: status || null,
        prioridade: prioridade || null,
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
