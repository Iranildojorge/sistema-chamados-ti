import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { CategoriaResponse, EquipeResponse } from '../../core/models/admin.model';
import { NormalizedHttpError } from '../../core/models/common.model';
import { AdminApiService } from '../../core/services/admin-api.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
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
  selector: 'app-categorias-admin-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    LoadingStateComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    ConfirmDialogComponent,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Gerenciar Categorias</h1>
        <p class="page-subtitle">
          Cadastre categorias de atendimento e proteja o histórico de chamados vinculados
        </p>
      </div>
    </div>

    @if (conflictCategoria(); as conflito) {
      <div class="alert alert-warn conflict-box" role="alert">
        <div>
          <strong>Exclusão bloqueada (HTTP 409) — {{ conflito.categoria.nome }}</strong>
          <p class="conflict-msg">{{ conflito.message }}</p>
        </div>
        @if (conflito.categoria.ativa) {
          <button
            type="button"
            class="btn btn-primary btn-sm"
            [disabled]="actionBusyId() === conflito.categoria.id"
            (click)="desativarCategoriaConflito(conflito.categoria)"
          >
            {{
              actionBusyId() === conflito.categoria.id
                ? 'Desativando...'
                : 'Desativar Categoria'
            }}
          </button>
        }
      </div>
    }

    @if (feedbackMsg()) {
      <div class="alert alert-success" role="status">{{ feedbackMsg() }}</div>
    }

    <app-error-banner [error]="actionError()" />

    <section class="card section-gap">
      <h3>{{ editingId() ? 'Editar Categoria' : 'Nova Categoria' }}</h3>
      <form [formGroup]="form" (ngSubmit)="salvar()" class="form-grid-2" novalidate>
        <div class="form-field">
          <label class="form-label" for="cat-nome">Nome da Categoria *</label>
          <input
            id="cat-nome"
            type="text"
            class="form-control"
            formControlName="nome"
            maxlength="100"
            [class.is-invalid]="!!fieldError('nome', 'Nome da categoria')"
            placeholder="Ex.: Hardware, Redes, Sistemas"
          />
          @if (fieldError('nome', 'Nome da categoria'); as msg) {
            <span class="field-error">{{ msg }}</span>
          }
        </div>

        <div class="form-field">
          <label class="form-label" for="cat-equipe">Equipe Responsável Padrão (ativa)</label>
          <select id="cat-equipe" class="form-control" formControlName="equipeResponsavelId">
            <option value="">Sem equipe padrão</option>
            @for (eq of equipesAtivas(); track eq.id) {
              <option [value]="eq.id">{{ eq.nome }} ({{ eq.setor }})</option>
            }
          </select>
        </div>

        <div class="form-actions-span">
          <button type="submit" class="btn btn-primary" [disabled]="submitting()">
            {{ submitting() ? 'Salvando...' : editingId() ? 'Salvar Alterações' : 'Criar Categoria' }}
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
        <app-loading-state message="Carregando categorias..." />
      </section>
    } @else if (!loadError()) {
      @if (categorias().length === 0) {
        <app-empty-state
          title="Nenhuma categoria cadastrada"
          description="Crie a primeira categoria no formulário acima."
        />
      } @else {
        <section class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Equipe Responsável</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (cat of categorias(); track cat.id) {
                  <tr>
                    <td><strong>{{ cat.nome }}</strong></td>
                    <td>{{ cat.equipeResponsavelNome || 'Não vinculada' }}</td>
                    <td>
                      <span class="badge" [class.badge-success]="cat.ativa" [class.badge-neutral]="!cat.ativa">
                        {{ cat.ativa ? 'Ativa' : 'Inativa' }}
                      </span>
                    </td>
                    <td>
                      <div class="row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" (click)="iniciarEdicao(cat)">
                          Editar
                        </button>
                        @if (cat.ativa) {
                          <button
                            type="button"
                            class="btn btn-secondary btn-sm"
                            [disabled]="actionBusyId() === cat.id"
                            (click)="desativar(cat)"
                          >
                            Desativar
                          </button>
                        } @else {
                          <button
                            type="button"
                            class="btn btn-primary btn-sm"
                            [disabled]="actionBusyId() === cat.id"
                            (click)="ativar(cat)"
                          >
                            Ativar
                          </button>
                        }
                        <button
                          type="button"
                          class="btn btn-danger btn-sm"
                          [disabled]="actionBusyId() === cat.id"
                          (click)="solicitarExclusao(cat)"
                        >
                          Excluir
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

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Confirmar exclusão de categoria"
      [message]="deleteConfirmMessage()"
      confirmLabel="Excluir"
      cancelLabel="Cancelar"
      [danger]="true"
      [busy]="deleting()"
      (confirmed)="confirmarExclusao()"
      (cancelled)="pendingDelete.set(null)"
    />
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

      .conflict-box {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }

      .conflict-msg {
        margin: 4px 0 0;
      }

      .row-actions {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }

      .btn-sm {
        min-height: 28px;
        padding: 4px 10px;
        font-size: 12px;
      }
    `,
  ],
})
export class CategoriasAdminPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminApi = inject(AdminApiService);

  readonly loading = signal(false);
  readonly loadError = signal<NormalizedHttpError | null>(null);
  readonly actionError = signal<NormalizedHttpError | null>(null);
  readonly feedbackMsg = signal('');

  readonly categorias = signal<CategoriaResponse[]>([]);
  readonly equipesAtivas = signal<EquipeResponse[]>([]);

  readonly editingId = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly actionBusyId = signal<string | null>(null);

  readonly pendingDelete = signal<CategoriaResponse | null>(null);
  readonly deleting = signal(false);
  readonly conflictCategoria = signal<{ categoria: CategoriaResponse; message: string } | null>(null);

  readonly deleteConfirmMessage = computed(() => {
    const nome = this.pendingDelete()?.nome ?? '';
    return `Deseja excluir a categoria "${nome}"? Categorias com chamados vinculados não podem ser excluídas.`;
  });

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, notBlankValidator, Validators.maxLength(100)]],
    equipeResponsavelId: [''],
  });

  ngOnInit(): void {
    this.carregar();
  }

  fieldError(controlName: 'nome', label: string): string | null {
    return getControlErrorMessage(this.form, controlName, label);
  }

  carregar(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.adminApi.listarEquipes(true).subscribe({
      next: (eqs) => this.equipesAtivas.set(eqs),
      error: () => undefined,
    });

    this.adminApi
      .listarCategorias(false)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list) => this.categorias.set(list),
        error: (err: unknown) => this.loadError.set(normalizeHttpError(err)),
      });
  }

  iniciarEdicao(cat: CategoriaResponse): void {
    this.editingId.set(cat.id);
    this.actionError.set(null);
    this.feedbackMsg.set('');
    this.form.setValue({
      nome: cat.nome,
      equipeResponsavelId: cat.equipeResponsavelId ?? '',
    });
  }

  cancelarEdicao(): void {
    this.editingId.set(null);
    this.form.reset({ nome: '', equipeResponsavelId: '' });
  }

  salvar(): void {
    this.actionError.set(null);
    this.feedbackMsg.set('');
    this.conflictCategoria.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.submitting()) {
      return;
    }

    const raw = this.form.getRawValue();
    const payload = {
      nome: raw.nome.trim(),
      equipeResponsavelId: raw.equipeResponsavelId || null,
    };

    this.submitting.set(true);
    const id = this.editingId();
    const req$ = id
      ? this.adminApi.atualizarCategoria(id, payload)
      : this.adminApi.criarCategoria(payload);

    req$.pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () => {
        this.feedbackMsg.set(id ? 'Categoria atualizada com sucesso.' : 'Categoria criada com sucesso.');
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

  ativar(cat: CategoriaResponse): void {
    this.actionError.set(null);
    this.feedbackMsg.set('');
    this.actionBusyId.set(cat.id);

    this.adminApi
      .ativarCategoria(cat.id)
      .pipe(finalize(() => this.actionBusyId.set(null)))
      .subscribe({
        next: () => {
          this.feedbackMsg.set(`Categoria "${cat.nome}" ativada com sucesso.`);
          this.carregar();
        },
        error: (err: unknown) => this.actionError.set(normalizeHttpError(err)),
      });
  }

  desativar(cat: CategoriaResponse): void {
    this.actionError.set(null);
    this.feedbackMsg.set('');
    this.actionBusyId.set(cat.id);

    this.adminApi
      .desativarCategoria(cat.id)
      .pipe(finalize(() => this.actionBusyId.set(null)))
      .subscribe({
        next: () => {
          this.conflictCategoria.set(null);
          this.feedbackMsg.set(`Categoria "${cat.nome}" desativada preservando o histórico.`);
          this.carregar();
        },
        error: (err: unknown) => this.actionError.set(normalizeHttpError(err)),
      });
  }

  desativarCategoriaConflito(cat: CategoriaResponse): void {
    this.desativar(cat);
  }

  solicitarExclusao(cat: CategoriaResponse): void {
    this.actionError.set(null);
    this.feedbackMsg.set('');
    this.conflictCategoria.set(null);
    this.pendingDelete.set(cat);
  }

  confirmarExclusao(): void {
    const cat = this.pendingDelete();
    if (!cat || this.deleting()) {
      return;
    }

    this.deleting.set(true);
    this.adminApi
      .excluirCategoria(cat.id)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: () => {
          this.pendingDelete.set(null);
          this.feedbackMsg.set(`Categoria "${cat.nome}" excluída com sucesso.`);
          this.carregar();
        },
        error: (err: unknown) => {
          this.pendingDelete.set(null);
          const normalized = normalizeHttpError(err);
          if (normalized.isConflict) {
            this.conflictCategoria.set({
              categoria: cat,
              message: normalized.message,
            });
            return;
          }
          this.actionError.set(normalized);
        },
      });
  }
}
