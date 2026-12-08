import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { EquipeResponse } from '../../core/models/admin.model';
import { NormalizedHttpError } from '../../core/models/common.model';
import { AdminApiService } from '../../core/services/admin-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoadingStateComponent } from '../../shared/components/loading-state.component';
import {
  applyFieldErrorsToForm,
  getControlErrorMessage,
  normalizeHttpError,
  notBlankValidator,
} from '../../shared/utils/form-error-mapper';

@Component({
  selector: 'app-equipes-admin-page',
  standalone: true,
  imports: [ReactiveFormsModule, LoadingStateComponent, EmptyStateComponent, ErrorBannerComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Gerenciar Equipes</h1>
        <p class="page-subtitle">Estruture equipes técnicas de atendimento e seus setores</p>
      </div>
    </div>

    @if (feedbackMsg()) {
      <div class="alert alert-success" role="status">{{ feedbackMsg() }}</div>
    }

    <app-error-banner [error]="actionError()" />

    <section class="card section-gap">
      <h3>{{ editingId() ? 'Editar Equipe' : 'Nova Equipe' }}</h3>
      <form [formGroup]="form" (ngSubmit)="salvar()" class="form-grid-2" novalidate>
        <div class="form-field">
          <label class="form-label" for="eq-nome">Nome da Equipe *</label>
          <input
            id="eq-nome"
            type="text"
            class="form-control"
            formControlName="nome"
            maxlength="100"
            [class.is-invalid]="!!fieldError('nome', 'Nome da equipe')"
            placeholder="Ex.: Suporte N1, Redes"
          />
          @if (fieldError('nome', 'Nome da equipe'); as msg) {
            <span class="field-error">{{ msg }}</span>
          }
        </div>

        <div class="form-field">
          <label class="form-label" for="eq-setor">Setor *</label>
          <input
            id="eq-setor"
            type="text"
            class="form-control"
            formControlName="setor"
            maxlength="100"
            [class.is-invalid]="!!fieldError('setor', 'Setor')"
            placeholder="Ex.: Infraestrutura, Conectividade"
          />
          @if (fieldError('setor', 'Setor'); as msg) {
            <span class="field-error">{{ msg }}</span>
          }
        </div>

        <div class="form-actions-span">
          <button type="submit" class="btn btn-primary" [disabled]="submitting()">
            {{ submitting() ? 'Salvando...' : editingId() ? 'Salvar Alterações' : 'Criar Equipe' }}
          </button>
          @if (editingId()) {
            <button type="button" class="btn btn-secondary" (click)="cancelarEdicao()">
              Cancelar Edição
            </button>
          }
        </div>
      </form>
    </section>

    <app-error-banner [error]="loadError()" retryLabel="Tentar novamente" (retry)="carregar()" />

    @if (loading()) {
      <section class="card">
        <app-loading-state message="Carregando equipes..." />
      </section>
    } @else if (!loadError()) {
      @if (equipes().length === 0) {
        <app-empty-state
          title="Nenhuma equipe cadastrada"
          description="Cadastre uma equipe acima para vincular técnicos e categorias."
        />
      } @else {
        <section class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Setor</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (eq of equipes(); track eq.id) {
                  <tr>
                    <td><strong>{{ eq.nome }}</strong></td>
                    <td>{{ eq.setor }}</td>
                    <td>
                      <span class="badge" [class.badge-success]="eq.ativa" [class.badge-neutral]="!eq.ativa">
                        {{ eq.ativa ? 'Ativa' : 'Inativa' }}
                      </span>
                    </td>
                    <td>
                      <div class="row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" (click)="iniciarEdicao(eq)">
                          Editar
                        </button>
                        <button
                          type="button"
                          class="btn btn-sm"
                          [class.btn-secondary]="eq.ativa"
                          [class.btn-primary]="!eq.ativa"
                          [disabled]="busyId() === eq.id"
                          (click)="alternarStatus(eq)"
                        >
                          {{ eq.ativa ? 'Desativar' : 'Ativar' }}
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    }
  `,
  styles: [
    `
      .section-gap {
        margin-bottom: 16px;
      }

      .form-actions-span {
        grid-column: 1 / -1;
        display: flex;
        gap: 8px;
      }

      .row-actions {
        display: flex;
        gap: 6px;
      }

      .btn-sm {
        min-height: 28px;
        padding: 4px 10px;
        font-size: 12px;
      }
    `,
  ],
})
export class EquipesAdminPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminApi = inject(AdminApiService);

  readonly loading = signal(false);
  readonly loadError = signal<NormalizedHttpError | null>(null);
  readonly actionError = signal<NormalizedHttpError | null>(null);
  readonly feedbackMsg = signal('');

  readonly equipes = signal<EquipeResponse[]>([]);
  readonly editingId = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly busyId = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, notBlankValidator, Validators.maxLength(100)]],
    setor: ['', [Validators.required, notBlankValidator, Validators.maxLength(100)]],
  });

  ngOnInit(): void {
    this.carregar();
  }

  fieldError(controlName: 'nome' | 'setor', label: string): string | null {
    return getControlErrorMessage(this.form, controlName, label);
  }

  carregar(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.adminApi
      .listarEquipes(false)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list) => this.equipes.set(list),
        error: (err: unknown) => this.loadError.set(normalizeHttpError(err)),
      });
  }

  iniciarEdicao(eq: EquipeResponse): void {
    this.editingId.set(eq.id);
    this.actionError.set(null);
    this.feedbackMsg.set('');
    this.form.setValue({ nome: eq.nome, setor: eq.setor });
  }

  cancelarEdicao(): void {
    this.editingId.set(null);
    this.form.reset({ nome: '', setor: '' });
  }

  salvar(): void {
    this.actionError.set(null);
    this.feedbackMsg.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.submitting()) {
      return;
    }

    const raw = this.form.getRawValue();
    const payload = { nome: raw.nome.trim(), setor: raw.setor.trim() };

    this.submitting.set(true);
    const id = this.editingId();
    const req$ = id
      ? this.adminApi.atualizarEquipe(id, payload)
      : this.adminApi.criarEquipe(payload);

    req$.pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () => {
        this.feedbackMsg.set(id ? 'Equipe atualizada com sucesso.' : 'Equipe criada com sucesso.');
        this.cancelarEdicao();
        this.carregar();
      },
      error: (err: unknown) => {
        const normalized = normalizeHttpError(err);
        if (normalized.fieldErrors.length > 0) {
          applyFieldErrorsToForm(this.form, normalized.fieldErrors);
        }
        this.actionError.set(normalized);
      },
    });
  }

  alternarStatus(eq: EquipeResponse): void {
    this.actionError.set(null);
    this.feedbackMsg.set('');
    this.busyId.set(eq.id);

    const novoStatus = !eq.ativa;
    this.adminApi
      .alterarStatusEquipe(eq.id, novoStatus)
      .pipe(finalize(() => this.busyId.set(null)))
      .subscribe({
        next: () => {
          this.feedbackMsg.set(
            `Equipe "${eq.nome}" ${novoStatus ? 'ativada' : 'desativada'} com sucesso.`
          );
          this.carregar();
        },
        error: (err: unknown) => this.actionError.set(normalizeHttpError(err)),
      });
  }
}
