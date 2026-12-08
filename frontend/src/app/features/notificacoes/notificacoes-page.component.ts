import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { NormalizedHttpError, PageResponse } from '../../core/models/common.model';
import { NotificacaoResponse } from '../../core/models/notificacao.model';
import { NotificacaoApiService } from '../../core/services/notificacao-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoadingStateComponent } from '../../shared/components/loading-state.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { normalizeHttpError } from '../../shared/utils/form-error-mapper';

@Component({
  selector: 'app-notificacoes-page',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    LoadingStateComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    PaginationComponent,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Notificações</h1>
        <p class="page-subtitle">Acompanhe atualizações e mudanças de status nos seus chamados</p>
      </div>
      <div class="header-actions">
        <button
          type="button"
          class="btn btn-secondary"
          [class.active-filter]="apenasNaoLidas()"
          [disabled]="loading()"
          (click)="alternarFiltro(!apenasNaoLidas())"
        >
          {{ apenasNaoLidas() ? 'Mostrando apenas não lidas' : 'Filtrar apenas não lidas' }}
        </button>
        <button
          type="button"
          class="btn btn-primary"
          [disabled]="busyAll() || notificacaoApi.naoLidasCount() === 0"
          (click)="marcarTodas()"
        >
          {{ busyAll() ? 'Marcando...' : 'Marcar todas como lidas' }}
        </button>
      </div>
    </div>

    <app-error-banner [error]="apiError()" retryLabel="Tentar novamente" (retry)="carregar()" />

    @if (loading()) {
      <section class="card">
        <app-loading-state message="Carregando notificações..." />
      </section>
    } @else if (!apiError() && pagina(); as pageData) {
      @if (pageData.content.length === 0) {
        <app-empty-state
          [title]="apenasNaoLidas() ? 'Nenhuma notificação não lida' : 'Nenhuma notificação recebida'"
          [description]="
            apenasNaoLidas()
              ? 'Todas as suas notificações já foram lidas.'
              : 'Você receberá avisos automáticos quando houver atualizações nos chamados.'
          "
          [actionLabel]="apenasNaoLidas() ? 'Ver todas as notificações' : ''"
          (action)="alternarFiltro(false)"
        />
      } @else {
        <section class="card">
          <ul class="notif-list">
            @for (item of pageData.content; track item.id) {
              <li class="notif-item" [class.unread]="!item.lida">
                <div class="notif-main">
                  <div class="notif-top">
                    <span class="protocolo-code">{{ item.protocolo }}</span>
                    <span class="badge" [class.badge-info]="!item.lida" [class.badge-neutral]="item.lida">
                      {{ item.lida ? 'Lida' : 'Não lida' }}
                    </span>
                    <span class="notif-date">{{ item.dataEnvio | date: 'dd/MM/yyyy HH:mm' }}</span>
                  </div>
                  <p class="notif-msg">{{ item.mensagem }}</p>
                </div>

                <div class="notif-actions">
                  <a class="btn btn-secondary btn-sm" [routerLink]="['/chamados', item.chamadoId]">
                    Ver Chamado
                  </a>
                  @if (!item.lida) {
                    <button
                      type="button"
                      class="btn btn-primary btn-sm"
                      [disabled]="markingId() === item.id"
                      (click)="marcarLida(item)"
                    >
                      {{ markingId() === item.id ? 'Salvando...' : 'Marcar como lida' }}
                    </button>
                  }
                </div>
              </li>
            }
          </ul>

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
      .header-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }

      .active-filter {
        border-color: var(--color-primary);
        background: var(--color-primary-soft);
        color: var(--color-info-text);
      }

      .notif-list {
        list-style: none;
        padding: 0;
        margin: 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .notif-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 14px;
        flex-wrap: wrap;
        padding: 12px 14px;
        border: 1px solid var(--color-border-subtle);
        border-radius: var(--radius-md);
      }

      .notif-item.unread {
        background: #f8fbff;
        border-color: #bfdbfe;
      }

      .notif-top {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 4px;
      }

      .notif-date {
        font-size: 12px;
        color: var(--color-text-muted);
      }

      .notif-msg {
        margin: 0;
      }

      .notif-actions {
        display: flex;
        gap: 8px;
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
export class NotificacoesPageComponent implements OnInit {
  readonly notificacaoApi = inject(NotificacaoApiService);

  readonly loading = signal(false);
  readonly apiError = signal<NormalizedHttpError | null>(null);
  readonly pagina = signal<PageResponse<NotificacaoResponse> | null>(null);
  readonly apenasNaoLidas = signal(false);
  readonly currentPage = signal(0);
  readonly markingId = signal<string | null>(null);
  readonly busyAll = signal(false);

  ngOnInit(): void {
    this.carregar();
    this.notificacaoApi.atualizarContadorNaoLidas().subscribe({ error: () => undefined });
  }

  alternarFiltro(somenteNaoLidas: boolean): void {
    this.apenasNaoLidas.set(somenteNaoLidas);
    this.currentPage.set(0);
    this.carregar();
  }

  irParaPagina(page: number): void {
    this.currentPage.set(page);
    this.carregar();
  }

  carregar(): void {
    this.loading.set(true);
    this.apiError.set(null);

    this.notificacaoApi
      .listar(this.apenasNaoLidas(), this.currentPage(), 20)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.pagina.set(res),
        error: (err: unknown) => this.apiError.set(normalizeHttpError(err)),
      });
  }

  marcarLida(item: NotificacaoResponse): void {
    if (item.lida || this.markingId()) {
      return;
    }

    this.markingId.set(item.id);
    this.apiError.set(null);

    this.notificacaoApi
      .marcarComoLida(item.id)
      .pipe(finalize(() => this.markingId.set(null)))
      .subscribe({
        next: () => {
          this.carregar();
        },
        error: (err: unknown) => this.apiError.set(normalizeHttpError(err)),
      });
  }

  marcarTodas(): void {
    if (this.busyAll()) {
      return;
    }

    this.busyAll.set(true);
    this.apiError.set(null);

    this.notificacaoApi
      .marcarTodasComoLidas()
      .pipe(finalize(() => this.busyAll.set(false)))
      .subscribe({
        next: () => {
          this.carregar();
        },
        error: (err: unknown) => this.apiError.set(normalizeHttpError(err)),
      });
  }
}
