import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { EquipeResponse, UsuarioResponse } from '../../core/models/admin.model';
import { NormalizedHttpError, PageResponse, Papel } from '../../core/models/common.model';
import { AdminApiService } from '../../core/services/admin-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoadingStateComponent } from '../../shared/components/loading-state.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  applyFieldErrorsToForm,
  getControlErrorMessage,
  normalizeHttpError,
  notBlankValidator,
} from '../../shared/utils/form-error-mapper';

@Component({
  selector: 'app-usuarios-admin-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    LoadingStateComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    PaginationComponent,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Gerenciar Usuários</h1>
        <p class="page-subtitle">Cadastre e administre contas de Solicitantes, Técnicos, Atendentes e Admins</p>
      </div>
    </div>

    @if (feedbackMsg()) {
      <div class="alert alert-success" role="status">{{ feedbackMsg() }}</div>
    }

    <app-error-banner [error]="actionError()" />

    <section class="card section-gap">
      <h3>{{ editingUser() ? 'Editar Usuário' : 'Novo Usuário' }}</h3>

      <form [formGroup]="form" (ngSubmit)="salvar()" novalidate>
        <div class="form-grid-2">
          <div class="form-field">
            <label class="form-label" for="usr-nome">Nome Completo *</label>
            <input
              id="usr-nome"
              type="text"
              class="form-control"
              formControlName="nome"
              maxlength="120"
              [class.is-invalid]="!!fieldError('nome', 'Nome')"
            />
            @if (fieldError('nome', 'Nome'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>

          <div class="form-field">
            <label class="form-label" for="usr-email">E-mail *</label>
            <input
              id="usr-email"
              type="email"
              class="form-control"
              formControlName="email"
              maxlength="150"
              [class.is-invalid]="!!fieldError('email', 'E-mail')"
            />
            @if (fieldError('email', 'E-mail'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>

          <div class="form-field">
            <label class="form-label" for="usr-matricula">Matrícula *</label>
            <input
              id="usr-matricula"
              type="text"
              class="form-control"
              formControlName="matricula"
              maxlength="40"
              [class.is-invalid]="!!fieldError('matricula', 'Matrícula')"
            />
            @if (fieldError('matricula', 'Matrícula'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>

          <div class="form-field">
            <label class="form-label" for="usr-papel">Papel *</label>
            <select
              id="usr-papel"
              class="form-control"
              formControlName="papel"
              (change)="aplicarValidadoresCondicionais()"
            >
              <option value="SOLICITANTE">SOLICITANTE</option>
              <option value="TECNICO">TECNICO</option>
              <option value="ATENDENTE">ATENDENTE</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>

          @if (!editingUser()) {
            <div class="form-field">
              <label class="form-label" for="usr-senha">Senha (6 a 100 caracteres) *</label>
              <input
                id="usr-senha"
                type="password"
                class="form-control"
                formControlName="senha"
                maxlength="100"
                [class.is-invalid]="!!fieldError('senha', 'Senha')"
              />
              @if (fieldError('senha', 'Senha'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>
          }

          @if (selectedPapel() === 'SOLICITANTE') {
            <div class="form-field">
              <label class="form-label" for="usr-setor">Setor *</label>
              <input
                id="usr-setor"
                type="text"
                class="form-control"
                formControlName="setor"
                maxlength="100"
                [class.is-invalid]="!!fieldError('setor', 'Setor')"
              />
              @if (fieldError('setor', 'Setor'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <div class="form-field">
              <label class="form-label" for="usr-contato">Contato (opcional)</label>
              <input
                id="usr-contato"
                type="text"
                class="form-control"
                formControlName="contato"
                maxlength="60"
                [class.is-invalid]="!!fieldError('contato', 'Contato')"
              />
              @if (fieldError('contato', 'Contato'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>
          }

          @if (selectedPapel() === 'TECNICO') {
            <div class="form-field">
              <label class="form-label" for="usr-especialidade">Especialidade *</label>
              <input
                id="usr-especialidade"
                type="text"
                class="form-control"
                formControlName="especialidade"
                maxlength="120"
                [class.is-invalid]="!!fieldError('especialidade', 'Especialidade')"
              />
              @if (fieldError('especialidade', 'Especialidade'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <div class="form-field">
              <label class="form-label" for="usr-equipe">Equipe de Atuação (ativa) *</label>
              <select
                id="usr-equipe"
                class="form-control"
                formControlName="equipeId"
                [class.is-invalid]="!!fieldError('equipeId', 'Equipe')"
              >
                <option value="">Selecione uma equipe ativa</option>
                @for (eq of equipesAtivas(); track eq.id) {
                  <option [value]="eq.id">{{ eq.nome }} ({{ eq.setor }})</option>
                }
              </select>
              @if (fieldError('equipeId', 'Equipe'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>
          }

          @if (selectedPapel() === 'ATENDENTE') {
            <div class="form-field">
              <label class="form-label" for="usr-ramal">Ramal (opcional)</label>
              <input
                id="usr-ramal"
                type="text"
                class="form-control"
                formControlName="ramal"
                maxlength="30"
                [class.is-invalid]="!!fieldError('ramal', 'Ramal')"
              />
              @if (fieldError('ramal', 'Ramal'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>
          }
        </div>

        <div class="actions-row">
          <button type="submit" class="btn btn-primary" [disabled]="submitting()">
            {{ submitting() ? 'Salvando...' : editingUser() ? 'Salvar Alterações' : 'Cadastrar Usuário' }}
          </button>
          @if (editingUser()) {
            <button type="button" class="btn btn-secondary" (click)="cancelarEdicao()">
              Cancelar Edição
            </button>
          }
        </div>
      </form>
    </section>

    <section class="card section-gap filter-card">
      <form [formGroup]="filtrosForm" (ngSubmit)="aplicarFiltros()" class="filter-bar">
        <div class="form-field">
          <label class="form-label" for="f-papel">Papel</label>
          <select id="f-papel" class="form-control" formControlName="papel">
            <option value="">Todos</option>
            <option value="SOLICITANTE">SOLICITANTE</option>
            <option value="TECNICO">TECNICO</option>
            <option value="ATENDENTE">ATENDENTE</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </div>

        <div class="form-field">
          <label class="form-label" for="f-ativo">Status</label>
          <select id="f-ativo" class="form-control" formControlName="ativo">
            <option value="">Todos</option>
            <option value="true">Ativos</option>
            <option value="false">Inativos</option>
          </select>
        </div>

        <div class="form-field">
          <label class="form-label" for="f-termo">Buscar (nome/matrícula)</label>
          <input id="f-termo" type="text" class="form-control" formControlName="termo" />
        </div>

        <div class="filter-actions">
          <button type="submit" class="btn btn-primary" [disabled]="loading()">Filtrar</button>
          <button type="button" class="btn btn-secondary" [disabled]="loading()" (click)="limparFiltros()">
            Limpar
          </button>
        </div>
      </form>
    </section>

    <app-error-banner [error]="loadError()" retryLabel="Tentar novamente" (retry)="carregar()" />

    @if (loading()) {
      <section class="card">
        <app-loading-state message="Carregando usuários..." />
      </section>
    } @else if (!loadError() && pagina(); as pageData) {
      @if (pageData.content.length === 0) {
        <app-empty-state
          title="Nenhum usuário encontrado"
          description="Ajuste os filtros ou cadastre um novo usuário acima."
        />
      } @else {
        <section class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nome / E-mail</th>
                  <th>Matrícula</th>
                  <th>Papel</th>
                  <th>Vínculo</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (usr of pageData.content; track usr.id) {
                  <tr>
                    <td>
                      <strong>{{ usr.nome }}</strong>
                      <div class="usr-meta">{{ usr.email }}</div>
                    </td>
                    <td><span class="protocolo-code">{{ usr.matricula }}</span></td>
                    <td><span class="badge badge-info">{{ usr.papel }}</span></td>
                    <td>
                      @if (usr.papel === 'SOLICITANTE') {
                        <span>Setor: {{ usr.setor }}</span>
                      } @else if (usr.papel === 'TECNICO') {
                        <span>{{ usr.equipeNome || 'Sem equipe' }} · {{ usr.especialidade }}</span>
                      } @else if (usr.papel === 'ATENDENTE') {
                        <span>Ramal: {{ usr.ramal || '—' }}</span>
                      } @else {
                        <span>Administração</span>
                      }
                    </td>
                    <td>
                      <span class="badge" [class.badge-success]="usr.ativo" [class.badge-neutral]="!usr.ativo">
                        {{ usr.ativo ? 'Ativo' : 'Inativo' }}
                      </span>
                    </td>
                    <td>
                      <div class="row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" (click)="iniciarEdicao(usr)">
                          Editar
                        </button>
                        <button
                          type="button"
                          class="btn btn-sm"
                          [class.btn-secondary]="usr.ativo"
                          [class.btn-primary]="!usr.ativo"
                          [disabled]="busyId() === usr.id"
                          (click)="alternarStatus(usr)"
                        >
                          {{ usr.ativo ? 'Desativar' : 'Ativar' }}
                        </button>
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
      .section-gap {
        margin-bottom: 16px;
      }

      .filter-card {
        padding: 16px 20px;
      }

      .filter-card .form-field {
        margin-bottom: 0;
      }

      .actions-row {
        display: flex;
        gap: 8px;
      }

      .usr-meta {
        font-size: 12px;
        color: var(--color-text-muted);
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
export class UsuariosAdminPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminApi = inject(AdminApiService);

  readonly loading = signal(false);
  readonly loadError = signal<NormalizedHttpError | null>(null);
  readonly actionError = signal<NormalizedHttpError | null>(null);
  readonly feedbackMsg = signal('');

  readonly pagina = signal<PageResponse<UsuarioResponse> | null>(null);
  readonly currentPage = signal(0);
  readonly equipesAtivas = signal<EquipeResponse[]>([]);

  readonly editingUser = signal<UsuarioResponse | null>(null);
  readonly submitting = signal(false);
  readonly busyId = signal<string | null>(null);

  readonly filtrosForm = this.fb.nonNullable.group({
    papel: ['' as Papel | ''],
    ativo: ['' as '' | 'true' | 'false'],
    termo: [''],
  });

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, notBlankValidator, Validators.maxLength(120)]],
    matricula: ['', [Validators.required, notBlankValidator, Validators.maxLength(40)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    senha: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
    papel: ['SOLICITANTE' as Papel, [Validators.required]],
    setor: [''],
    contato: [''],
    especialidade: [''],
    equipeId: [''],
    ramal: [''],
  });

  readonly selectedPapel = computed(() => {
    const editing = this.editingUser();
    return editing ? editing.papel : this.papelSignal();
  });

  private readonly papelSignal = signal<Papel>('SOLICITANTE');

  ngOnInit(): void {
    this.form.controls.papel.valueChanges.subscribe((p) => {
      this.papelSignal.set(p);
      this.aplicarValidadoresCondicionais();
    });
    this.aplicarValidadoresCondicionais();
    this.adminApi.listarEquipes(true).subscribe({
      next: (eqs) => this.equipesAtivas.set(eqs),
      error: () => undefined,
    });
    this.carregar();
  }

  aplicarValidadoresCondicionais(): void {
    const papel = this.editingUser()?.papel ?? this.form.controls.papel.value;
    this.papelSignal.set(papel);

    const { setor, contato, especialidade, equipeId, ramal, matricula, senha, papel: papelCtrl } =
      this.form.controls;

    setor.clearValidators();
    contato.clearValidators();
    especialidade.clearValidators();
    equipeId.clearValidators();
    ramal.clearValidators();

    if (papel === 'SOLICITANTE') {
      setor.setValidators([Validators.required, notBlankValidator, Validators.maxLength(100)]);
      contato.setValidators([Validators.maxLength(60)]);
    } else if (papel === 'TECNICO') {
      especialidade.setValidators([Validators.required, notBlankValidator, Validators.maxLength(120)]);
      equipeId.setValidators([Validators.required]);
    } else if (papel === 'ATENDENTE') {
      ramal.setValidators([Validators.maxLength(30)]);
    }

    if (this.editingUser()) {
      matricula.disable({ emitEvent: false });
      papelCtrl.disable({ emitEvent: false });
      senha.clearValidators();
      senha.disable({ emitEvent: false });
    } else {
      matricula.enable({ emitEvent: false });
      papelCtrl.enable({ emitEvent: false });
      senha.setValidators([Validators.required, Validators.minLength(6), Validators.maxLength(100)]);
      senha.enable({ emitEvent: false });
    }

    setor.updateValueAndValidity({ emitEvent: false });
    contato.updateValueAndValidity({ emitEvent: false });
    especialidade.updateValueAndValidity({ emitEvent: false });
    equipeId.updateValueAndValidity({ emitEvent: false });
    ramal.updateValueAndValidity({ emitEvent: false });
    senha.updateValueAndValidity({ emitEvent: false });
  }

  fieldError(
    controlName:
      | 'nome'
      | 'matricula'
      | 'email'
      | 'senha'
      | 'setor'
      | 'contato'
      | 'especialidade'
      | 'equipeId'
      | 'ramal',
    label: string
  ): string | null {
    return getControlErrorMessage(this.form, controlName, label);
  }

  aplicarFiltros(): void {
    this.currentPage.set(0);
    this.carregar();
  }

  limparFiltros(): void {
    this.filtrosForm.reset({ papel: '', ativo: '', termo: '' });
    this.currentPage.set(0);
    this.carregar();
  }

  irParaPagina(page: number): void {
    this.currentPage.set(page);
    this.carregar();
  }

  carregar(): void {
    this.loading.set(true);
    this.loadError.set(null);

    const { papel, ativo, termo } = this.filtrosForm.getRawValue();

    this.adminApi
      .listarUsuarios({
        papel: papel || null,
        ativo: ativo === '' ? null : ativo === 'true',
        termo: termo.trim() || null,
        page: this.currentPage(),
        size: 20,
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.pagina.set(res),
        error: (err: unknown) => this.loadError.set(normalizeHttpError(err)),
      });
  }

  iniciarEdicao(usr: UsuarioResponse): void {
    this.editingUser.set(usr);
    this.actionError.set(null);
    this.feedbackMsg.set('');

    this.form.patchValue({
      nome: usr.nome,
      matricula: usr.matricula,
      email: usr.email,
      senha: '',
      papel: usr.papel,
      setor: usr.setor ?? '',
      contato: usr.contato ?? '',
      especialidade: usr.especialidade ?? '',
      equipeId: usr.equipeId ?? '',
      ramal: usr.ramal ?? '',
    });
    this.aplicarValidadoresCondicionais();
  }

  cancelarEdicao(): void {
    this.editingUser.set(null);
    this.form.reset({
      nome: '',
      matricula: '',
      email: '',
      senha: '',
      papel: 'SOLICITANTE',
      setor: '',
      contato: '',
      especialidade: '',
      equipeId: '',
      ramal: '',
    });
    this.aplicarValidadoresCondicionais();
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
    const editing = this.editingUser();
    this.submitting.set(true);

    if (editing) {
      this.adminApi
        .atualizarUsuario(editing.id, {
          nome: raw.nome.trim(),
          email: raw.email.trim(),
          setor: editing.papel === 'SOLICITANTE' ? raw.setor.trim() : null,
          contato: editing.papel === 'SOLICITANTE' ? raw.contato.trim() || null : null,
          especialidade: editing.papel === 'TECNICO' ? raw.especialidade.trim() : null,
          equipeId: editing.papel === 'TECNICO' ? raw.equipeId : null,
          ramal: editing.papel === 'ATENDENTE' ? raw.ramal.trim() || null : null,
        })
        .pipe(finalize(() => this.submitting.set(false)))
        .subscribe({
          next: () => {
            this.feedbackMsg.set('Usuário atualizado com sucesso.');
            this.cancelarEdicao();
            this.carregar();
          },
          error: (err: unknown) => this.tratarErroFormulario(err),
        });
      return;
    }

    this.adminApi
      .criarUsuario({
        nome: raw.nome.trim(),
        matricula: raw.matricula.trim(),
        email: raw.email.trim(),
        senha: raw.senha,
        papel: raw.papel,
        setor: raw.papel === 'SOLICITANTE' ? raw.setor.trim() : null,
        contato: raw.papel === 'SOLICITANTE' ? raw.contato.trim() || null : null,
        especialidade: raw.papel === 'TECNICO' ? raw.especialidade.trim() : null,
        equipeId: raw.papel === 'TECNICO' ? raw.equipeId : null,
        ramal: raw.papel === 'ATENDENTE' ? raw.ramal.trim() || null : null,
      })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.feedbackMsg.set('Usuário cadastrado com sucesso.');
          this.cancelarEdicao();
          this.carregar();
        },
        error: (err: unknown) => this.tratarErroFormulario(err),
      });
  }

  alternarStatus(usr: UsuarioResponse): void {
    this.actionError.set(null);
    this.feedbackMsg.set('');
    this.busyId.set(usr.id);

    const novoStatus = !usr.ativo;
    this.adminApi
      .alterarStatusUsuario(usr.id, novoStatus)
      .pipe(finalize(() => this.busyId.set(null)))
      .subscribe({
        next: () => {
          this.feedbackMsg.set(
            `Usuário "${usr.nome}" ${novoStatus ? 'ativado' : 'desativado'} com sucesso.`
          );
          this.carregar();
        },
        error: (err: unknown) => this.actionError.set(normalizeHttpError(err)),
      });
  }

  private tratarErroFormulario(err: unknown): void {
    const normalized = normalizeHttpError(err);
    if (normalized.fieldErrors.length > 0) {
      applyFieldErrorsToForm(this.form, normalized.fieldErrors);
    }
    this.actionError.set(normalized);
  }
}
