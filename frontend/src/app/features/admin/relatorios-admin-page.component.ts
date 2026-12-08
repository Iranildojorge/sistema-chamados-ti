import { DecimalPipe, KeyValuePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { CategoriaResponse, EquipeResponse } from '../../core/models/admin.model';
import { FormatoRelatorio, NormalizedHttpError, Prioridade } from '../../core/models/common.model';
import { IndicadoresRelatorioResponse, RelatorioFiltros } from '../../core/models/relatorio.model';
import { AdminApiService } from '../../core/services/admin-api.service';
import { RelatorioApiService } from '../../core/services/relatorio-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoadingStateComponent } from '../../shared/components/loading-state.component';
import { normalizeHttpError } from '../../shared/utils/form-error-mapper';

@Component({
  selector: 'app-relatorios-admin-page',
  standalone: true,
  imports: [
    DecimalPipe,
    KeyValuePipe,
    ReactiveFormsModule,
    LoadingStateComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Relatórios e Indicadores</h1>
        <p class="page-subtitle">Acompanhe métricas operacionais, distribuições e exporte PDF/CSV</p>
      </div>
      <div class="export-actions">
        <button
          type="button"
          class="btn btn-secondary"
          [disabled]="exporting() !== null || loading()"
          (click)="exportar('CSV')"
        >
          {{ exporting() === 'CSV' ? 'Exportando CSV...' : 'Exportar CSV' }}
        </button>
        <button
          type="button"
          class="btn btn-primary"
          [disabled]="exporting() !== null || loading()"
          (click)="exportar('PDF')"
        >
          {{ exporting() === 'PDF' ? 'Exportando PDF...' : 'Exportar PDF' }}
        </button>
      </div>
    </div>

    <section class="card section-gap filter-card" aria-label="Filtros do relatório">
      <form [formGroup]="filtrosForm" (ngSubmit)="aplicarFiltros()" class="filter-bar">
        <div class="form-field">
          <label class="form-label" for="rel-inicio">Data inicial</label>
          <input id="rel-inicio" type="date" class="form-control" formControlName="dataInicio" />
        </div>

        <div class="form-field">
          <label class="form-label" for="rel-fim">Data final</label>
          <input id="rel-fim" type="date" class="form-control" formControlName="dataFim" />
        </div>

        <div class="form-field">
          <label class="form-label" for="rel-cat">Categoria</label>
          <select id="rel-cat" class="form-control" formControlName="categoriaId">
            <option value="">Todas</option>
            @for (cat of categorias(); track cat.id) {
              <option [value]="cat.id">{{ cat.nome }}</option>
            }
          </select>
        </div>

        <div class="form-field">
          <label class="form-label" for="rel-prio">Prioridade</label>
          <select id="rel-prio" class="form-control" formControlName="prioridade">
            <option value="">Todas</option>
            <option value="ALTA">ALTA</option>
            <option value="MEDIA">MEDIA</option>
            <option value="BAIXA">BAIXA</option>
          </select>
        </div>

        <div class="form-field">
          <label class="form-label" for="rel-eq">Equipe</label>
          <select id="rel-eq" class="form-control" formControlName="equipeId">
            <option value="">Todas</option>
            @for (eq of equipes(); track eq.id) {
              <option [value]="eq.id">{{ eq.nome }}</option>
            }
          </select>
        </div>

        <div class="form-field">
          <label class="form-label" for="rel-setor">Setor</label>
          <input id="rel-setor" type="text" class="form-control" formControlName="setor" placeholder="Setor" />
        </div>

        <div class="filter-actions">
          <button type="submit" class="btn btn-primary" [disabled]="loading()">Aplicar Filtros</button>
          <button type="button" class="btn btn-secondary" [disabled]="loading()" (click)="limparFiltros()">
            Limpar
          </button>
        </div>
      </form>

      @if (periodoInvalidoError()) {
        <div class="alert alert-error period-err" role="alert">{{ periodoInvalidoError() }}</div>
      }
    </section>

    <app-error-banner [error]="apiError()" retryLabel="Recarregar" (retry)="carregar()" />

    @if (loading()) {
      <section class="card">
        <app-loading-state message="Calculando indicadores..." />
      </section>
    } @else if (!apiError() && indicadores(); as kpi) {
      <div class="kpi-grid section-gap">
        <div class="card kpi-card">
          <span class="kpi-label">Total de Chamados</span>
          <strong class="kpi-value">{{ kpi.totalChamados }}</strong>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Concluídos</span>
          <strong class="kpi-value text-success">{{ kpi.concluidos }}</strong>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Pendentes</span>
          <strong class="kpi-value text-primary">{{ kpi.pendentes }}</strong>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Reaberturas</span>
          <strong class="kpi-value text-warn">{{ kpi.totalReaberturas }}</strong>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Taxa de Reabertura</span>
          <strong class="kpi-value">{{ kpi.taxaReaberturaPercentual | number: '1.1-2' }}%</strong>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Tempo Médio Atendimento</span>
          <strong class="kpi-value">{{ kpi.tempoMedioAtendimentoMinutos | number: '1.0-1' }} min</strong>
        </div>
      </div>

      @if (kpi.totalChamados === 0) {
        <app-empty-state
          title="Nenhum chamado encontrado para o período e filtros"
          description="Ajuste os filtros acima para visualizar as distribuições detalhadas."
          actionLabel="Limpar filtros"
          (action)="limparFiltros()"
        />
      } @else {
        <div class="dist-grid">
          <section class="card">
            <h3>Por Status</h3>
            <ul class="dist-list">
              @for (item of kpi.porStatus | keyvalue; track item.key) {
                <li class="dist-item">
                  <span>{{ item.key }}</span>
                  <strong>{{ item.value }}</strong>
                </li>
              }
            </ul>
          </section>

          <section class="card">
            <h3>Por Prioridade</h3>
            <ul class="dist-list">
              @for (item of kpi.porPrioridade | keyvalue; track item.key) {
                <li class="dist-item">
                  <span>{{ item.key }}</span>
                  <strong>{{ item.value }}</strong>
                </li>
              }
            </ul>
          </section>

          <section class="card">
            <h3>Por Categoria</h3>
            <ul class="dist-list">
              @for (item of kpi.porCategoria | keyvalue; track item.key) {
                <li class="dist-item">
                  <span>{{ item.key }}</span>
                  <strong>{{ item.value }}</strong>
                </li>
              }
            </ul>
          </section>

          <section class="card">
            <h3>Por Equipe</h3>
            <ul class="dist-list">
              @for (item of kpi.porEquipe | keyvalue; track item.key) {
                <li class="dist-item">
                  <span>{{ item.key }}</span>
                  <strong>{{ item.value }}</strong>
                </li>
              }
            </ul>
          </section>
        </div>
      }
    }
  `,
  styles: [
    `
      .section-gap {
        margin-bottom: 16px;
      }

      .export-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }

      .filter-card {
        padding: 16px 20px;
      }

      .filter-card .form-field {
        margin-bottom: 0;
      }

      .period-err {
        margin-top: 12px;
        margin-bottom: 0;
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 12px;
      }

      .kpi-card {
        padding: 16px;
      }

      .kpi-label {
        display: block;
        font-size: 12px;
        color: var(--color-text-muted);
        margin-bottom: 6px;
      }

      .kpi-value {
        font-size: 24px;
        font-weight: 700;
        color: var(--color-text);
      }

      .text-success {
        color: var(--color-success-text);
      }

      .text-primary {
        color: var(--color-primary);
      }

      .text-warn {
        color: var(--color-warn-text);
      }

      .dist-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 16px;
      }

      .dist-list {
        list-style: none;
        padding: 0;
        margin: 12px 0 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .dist-item {
        display: flex;
        justify-content: space-between;
        padding: 8px 10px;
        background: var(--color-surface-muted);
        border-radius: var(--radius-md);
        font-size: 13px;
      }
    `,
  ],
})
export class RelatoriosAdminPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly relatorioApi = inject(RelatorioApiService);
  private readonly adminApi = inject(AdminApiService);

  readonly loading = signal(false);
  readonly apiError = signal<NormalizedHttpError | null>(null);
  readonly periodoInvalidoError = signal<string>('');
  readonly exporting = signal<FormatoRelatorio | null>(null);

  readonly indicadores = signal<IndicadoresRelatorioResponse | null>(null);
  readonly categorias = signal<CategoriaResponse[]>([]);
  readonly equipes = signal<EquipeResponse[]>([]);

  readonly filtrosForm = this.fb.nonNullable.group({
    dataInicio: [''],
    dataFim: [''],
    categoriaId: [''],
    prioridade: ['' as Prioridade | ''],
    equipeId: [''],
    setor: [''],
  });

  readonly periodoValido = computed(() => {
    const { dataInicio, dataFim } = this.filtrosForm.getRawValue();
    return !(dataInicio && dataFim && dataInicio > dataFim);
  });

  ngOnInit(): void {
    this.adminApi.listarCategorias(false).subscribe({
      next: (list) => this.categorias.set(list),
      error: () => undefined,
    });
    this.adminApi.listarEquipes(false).subscribe({
      next: (list) => this.equipes.set(list),
      error: () => undefined,
    });
    this.carregar();
  }

  aplicarFiltros(): void {
    if (!this.validarPeriodo()) {
      return;
    }
    this.carregar();
  }

  limparFiltros(): void {
    this.periodoInvalidoError.set('');
    this.filtrosForm.reset({
      dataInicio: '',
      dataFim: '',
      categoriaId: '',
      prioridade: '',
      equipeId: '',
      setor: '',
    });
    this.carregar();
  }

  carregar(): void {
    if (!this.validarPeriodo()) {
      return;
    }

    this.loading.set(true);
    this.apiError.set(null);

    this.relatorioApi
      .obterIndicadores(this.montarFiltrosApi())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.indicadores.set(res),
        error: (err: unknown) => this.apiError.set(normalizeHttpError(err)),
      });
  }

  exportar(formato: FormatoRelatorio): void {
    if (!this.validarPeriodo() || this.exporting()) {
      return;
    }

    this.apiError.set(null);
    this.exporting.set(formato);

    this.relatorioApi
      .exportar(formato, this.montarFiltrosApi())
      .pipe(finalize(() => this.exporting.set(null)))
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = formato === 'PDF' ? 'relatorio-chamados.pdf' : 'relatorio-chamados.csv';
          document.body.appendChild(link);
          link.click();
          link.remove();
          URL.revokeObjectURL(url);
        },
        error: (err: unknown) => this.apiError.set(normalizeHttpError(err)),
      });
  }

  validarPeriodo(): boolean {
    const { dataInicio, dataFim } = this.filtrosForm.getRawValue();
    if (dataInicio && dataFim && dataInicio > dataFim) {
      this.periodoInvalidoError.set(
        'Período inválido: a data inicial deve ser anterior ou igual à data final.'
      );
      return false;
    }
    this.periodoInvalidoError.set('');
    return true;
  }

  private montarFiltrosApi(): RelatorioFiltros {
    const raw = this.filtrosForm.getRawValue();
    return {
      dataInicio: raw.dataInicio ? `${raw.dataInicio}T00:00:00` : null,
      dataFim: raw.dataFim ? `${raw.dataFim}T23:59:59` : null,
      categoriaId: raw.categoriaId || null,
      prioridade: raw.prioridade || null,
      equipeId: raw.equipeId || null,
      setor: raw.setor.trim() || null,
    };
  }
}
