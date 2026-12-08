import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, concatMap, finalize, from, of, toArray } from 'rxjs';
import { AnexoResponse } from '../../core/models/anexo.model';
import { CategoriaResponse } from '../../core/models/categoria.model';
import { ChamadoDetalheResponse } from '../../core/models/chamado.model';
import { NormalizedHttpError, Prioridade } from '../../core/models/common.model';
import { UsuarioResponse } from '../../core/models/usuario.model';
import { AnexoApiService } from '../../core/services/anexo-api.service';
import { CategoriaApiService } from '../../core/services/categoria-api.service';
import { ChamadoApiService } from '../../core/services/chamado-api.service';
import { UsuarioApiService } from '../../core/services/usuario-api.service';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoadingStateComponent } from '../../shared/components/loading-state.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { formatFileSize, validateAttachmentFile } from '../../shared/utils/file-validator';
import {
  applyFieldErrorsToForm,
  getControlErrorMessage,
  normalizeHttpError,
  notBlankValidator,
} from '../../shared/utils/form-error-mapper';

@Component({
  selector: 'app-abrir-balcao-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ErrorBannerComponent,
    LoadingStateComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Abrir Chamado no Balcão</h1>
        <p class="page-subtitle">Registre atendimentos presenciais ou telefônicos em nome de um solicitante</p>
      </div>
      <a class="btn btn-secondary" routerLink="/operacao/fila">Voltar para Fila</a>
    </div>

    @if (createdChamado(); as chamado) {
      <section class="card" aria-live="polite">
        <div class="alert alert-success">
          <strong>Chamado registrado com sucesso para {{ chamado.solicitanteNome }}!</strong>
          Protocolo: <span class="protocolo-code">{{ chamado.protocolo }}</span>
        </div>

        <p><strong>Título:</strong> {{ chamado.titulo }}</p>
        <p><strong>Status atual:</strong> <app-status-badge [status]="chamado.status" /></p>

        @if (failedAnexos().length > 0) {
          <div class="alert alert-warn" role="alert">
            <strong>Chamado criado, mas alguns anexos foram recusados:</strong>
            <ul>
              @for (falha of failedAnexos(); track falha.fileName) {
                <li><strong>{{ falha.fileName }}:</strong> {{ falha.message }}</li>
              }
            </ul>
          </div>
        }

        <div class="actions-row">
          <a class="btn btn-primary" [routerLink]="['/chamados', chamado.id]">Ver / Encaminhar Chamado</a>
          <a class="btn btn-secondary" routerLink="/operacao/fila">Ir para Fila</a>
          <button type="button" class="btn btn-secondary" (click)="resetar()">Novo Registro</button>
        </div>
      </section>
    } @else {
      <section class="card section-gap" aria-label="Localizar solicitante">
        <h3>1. Identificar Solicitante</h3>
        <div class="search-row">
          <div class="form-field search-input">
            <label class="form-label" for="busca-solicitante">Buscar solicitante (nome ou matrícula)</label>
            <input
              id="busca-solicitante"
              type="text"
              class="form-control"
              [formControl]="buscaSolicitanteCtrl"
              (keyup.enter)="buscarSolicitantes()"
              placeholder="Ex.: SOL001 ou Maria"
            />
          </div>
          <button
            type="button"
            class="btn btn-secondary"
            [disabled]="searchingSolicitantes()"
            (click)="buscarSolicitantes()"
          >
            {{ searchingSolicitantes() ? 'Buscando...' : 'Buscar' }}
          </button>
        </div>

        <app-error-banner [error]="solicitantesError()" />

        @if (searchingSolicitantes()) {
          <app-loading-state message="Consultando solicitantes..." />
        } @else if (buscaRealizada() && solicitantesEncontrados().length === 0) {
          <div class="alert alert-info">
            Nenhum solicitante encontrado com esse termo. Você pode informar a matrícula manualmente abaixo.
          </div>
        } @else if (solicitantesEncontrados().length > 0) {
          <ul class="solicitante-list">
            @for (sol of solicitantesEncontrados(); track sol.id) {
              <li
                class="solicitante-item"
                [class.selected]="selectedSolicitante()?.id === sol.id"
                [class.inactive]="!sol.ativo"
              >
                <div>
                  <strong>{{ sol.nome }}</strong>
                  <span class="protocolo-code">({{ sol.matricula }})</span>
                  <div class="solicitante-meta">
                    Setor: {{ sol.setor || 'Não informado' }} · {{ sol.email }}
                  </div>
                </div>
                <div class="solicitante-actions">
                  @if (!sol.ativo) {
                    <span class="badge badge-warn">Inativo — bloqueado</span>
                  } @else {
                    <button
                      type="button"
                      class="btn btn-sm"
                      [class.btn-primary]="selectedSolicitante()?.id === sol.id"
                      [class.btn-secondary]="selectedSolicitante()?.id !== sol.id"
                      (click)="selecionarSolicitante(sol)"
                    >
                      {{ selectedSolicitante()?.id === sol.id ? 'Selecionado' : 'Selecionar' }}
                    </button>
                  }
                </div>
              </li>
            }
          </ul>
        }
      </section>

      <section class="card">
        <h3>2. Dados do Chamado</h3>

        @if (selectedSolicitante(); as sol) {
          <div class="alert alert-info row-between">
            <span>
              Solicitante selecionado: <strong>{{ sol.nome }}</strong> ({{ sol.matricula }})
            </span>
            <button type="button" class="btn btn-secondary btn-sm" (click)="limparSolicitante()">
              Trocar
            </button>
          </div>
        }

        <app-error-banner [error]="apiError()" />

        @if (identificacaoError()) {
          <div class="alert alert-error" role="alert">{{ identificacaoError() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          @if (!selectedSolicitante()) {
            <div class="form-field">
              <label class="form-label" for="matriculaSolicitante">
                Matrícula do Solicitante (caso não selecionado na busca acima)
              </label>
              <input
                id="matriculaSolicitante"
                type="text"
                class="form-control"
                formControlName="matriculaSolicitante"
                maxlength="40"
                [class.is-invalid]="!!fieldError('matriculaSolicitante', 'Matrícula do solicitante')"
                placeholder="Ex.: SOL001"
              />
              @if (fieldError('matriculaSolicitante', 'Matrícula do solicitante'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>
          }

          <div class="form-field">
            <label class="form-label" for="balcao-titulo">Título *</label>
            <input
              id="balcao-titulo"
              type="text"
              class="form-control"
              formControlName="titulo"
              maxlength="150"
              [class.is-invalid]="!!fieldError('titulo', 'Título')"
              placeholder="Resumo do problema relatado"
            />
            @if (fieldError('titulo', 'Título'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>

          <div class="form-grid-2">
            <div class="form-field">
              <label class="form-label" for="balcao-categoria">Categoria *</label>
              <select
                id="balcao-categoria"
                class="form-control"
                formControlName="categoriaId"
                [class.is-invalid]="!!fieldError('categoriaId', 'Categoria')"
              >
                <option value="">Selecione uma categoria</option>
                @for (cat of categorias(); track cat.id) {
                  <option [value]="cat.id">{{ cat.nome }}</option>
                }
              </select>
              @if (fieldError('categoriaId', 'Categoria'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <div class="form-field">
              <label class="form-label" for="balcao-prioridade">Prioridade *</label>
              <select
                id="balcao-prioridade"
                class="form-control"
                formControlName="prioridade"
                [class.is-invalid]="!!fieldError('prioridade', 'Prioridade')"
              >
                <option value="">Selecione a prioridade</option>
                <option value="BAIXA">BAIXA</option>
                <option value="MEDIA">MEDIA</option>
                <option value="ALTA">ALTA</option>
              </select>
              @if (fieldError('prioridade', 'Prioridade'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-field">
              <label class="form-label" for="balcao-setor">Setor *</label>
              <input
                id="balcao-setor"
                type="text"
                class="form-control"
                formControlName="setor"
                maxlength="100"
                [class.is-invalid]="!!fieldError('setor', 'Setor')"
                placeholder="Setor do solicitante"
              />
              @if (fieldError('setor', 'Setor'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <div class="form-field">
              <label class="form-label" for="balcao-equipamento">Equipamento (opcional)</label>
              <input
                id="balcao-equipamento"
                type="text"
                class="form-control"
                formControlName="equipamento"
                maxlength="120"
                placeholder="Patrimônio ou modelo"
              />
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="balcao-descricao">Descrição *</label>
            <textarea
              id="balcao-descricao"
              rows="4"
              class="form-control"
              formControlName="descricao"
              [class.is-invalid]="!!fieldError('descricao', 'Descrição')"
              placeholder="Detalhes do atendimento de balcão"
            ></textarea>
            @if (fieldError('descricao', 'Descrição'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>

          <div class="form-field">
            <label class="form-label" for="balcao-anexos">
              Anexos (opcional — PNG, JPG, JPEG, PDF ou TXT até 5 MB)
            </label>
            <input
              id="balcao-anexos"
              type="file"
              class="form-control"
              multiple
              accept=".png,.jpg,.jpeg,.pdf,.txt"
              (change)="onFilesSelected($event)"
            />
            @if (attachmentErrors().length > 0) {
              <div class="alert alert-error" role="alert">
                @for (err of attachmentErrors(); track err) {
                  <div>{{ err }}</div>
                }
              </div>
            }
            @if (selectedFiles().length > 0) {
              <ul class="selected-files">
                @for (file of selectedFiles(); track file.name + file.size; let i = $index) {
                  <li class="selected-file-item">
                    <span>{{ file.name }} ({{ formatSize(file.size) }})</span>
                    <button
                      type="button"
                      class="btn btn-secondary btn-sm"
                      (click)="removerArquivo(i)"
                    >
                      Remover
                    </button>
                  </li>
                }
              </ul>
            }
          </div>

          <div class="actions-row">
            <button type="submit" class="btn btn-primary" [disabled]="submitting()">
              {{ submitting() ? 'Registrando...' : 'Registrar Chamado' }}
            </button>
            <a class="btn btn-secondary" routerLink="/operacao/fila">Cancelar</a>
          </div>
        </form>
      </section>
    }
  `,
  styles: [
    `
      .section-gap {
        margin-bottom: 16px;
      }

      .search-row {
        display: flex;
        gap: 10px;
        align-items: flex-end;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }

      .search-input {
        flex: 1;
        min-width: 240px;
        margin-bottom: 0;
      }

      .solicitante-list {
        list-style: none;
        padding: 0;
        margin: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .solicitante-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border: 1px solid var(--color-border-subtle);
        border-radius: var(--radius-md);
      }

      .solicitante-item.selected {
        border-color: var(--color-primary);
        background: #f8fbff;
      }

      .solicitante-item.inactive {
        opacity: 0.75;
        background: var(--color-surface-muted);
      }

      .solicitante-meta {
        font-size: 12px;
        color: var(--color-text-muted);
      }

      .row-between {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
      }

      .actions-row {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }

      .selected-files {
        list-style: none;
        padding: 0;
        margin: 8px 0 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .selected-file-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 12px;
        background: var(--color-surface-muted);
        border-radius: var(--radius-md);
        font-size: 13px;
      }

      .btn-sm {
        min-height: 28px;
        padding: 4px 10px;
        font-size: 12px;
      }
    `,
  ],
})
export class AbrirBalcaoPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly usuarioApi = inject(UsuarioApiService);
  private readonly categoriaApi = inject(CategoriaApiService);
  private readonly chamadoApi = inject(ChamadoApiService);
  private readonly anexoApi = inject(AnexoApiService);

  readonly buscaSolicitanteCtrl = this.fb.nonNullable.control('');
  readonly searchingSolicitantes = signal(false);
  readonly buscaRealizada = signal(false);
  readonly solicitantesError = signal<NormalizedHttpError | null>(null);
  readonly solicitantesEncontrados = signal<UsuarioResponse[]>([]);
  readonly selectedSolicitante = signal<UsuarioResponse | null>(null);

  readonly categorias = signal<CategoriaResponse[]>([]);
  readonly submitting = signal(false);
  readonly apiError = signal<NormalizedHttpError | null>(null);
  readonly identificacaoError = signal<string>('');

  readonly selectedFiles = signal<File[]>([]);
  readonly attachmentErrors = signal<string[]>([]);
  readonly createdChamado = signal<ChamadoDetalheResponse | null>(null);
  readonly failedAnexos = signal<{ fileName: string; message: string }[]>([]);

  readonly form = this.fb.nonNullable.group({
    matriculaSolicitante: ['', [Validators.maxLength(40)]],
    titulo: ['', [Validators.required, notBlankValidator, Validators.maxLength(150)]],
    categoriaId: ['', [Validators.required]],
    prioridade: ['' as Prioridade | '', [Validators.required]],
    setor: ['', [Validators.required, notBlankValidator, Validators.maxLength(100)]],
    equipamento: ['', [Validators.maxLength(120)]],
    descricao: ['', [Validators.required, notBlankValidator]],
  });

  ngOnInit(): void {
    this.categoriaApi.listar(true).subscribe({
      next: (list) => this.categorias.set(list),
      error: () => undefined,
    });
  }

  buscarSolicitantes(): void {
    this.searchingSolicitantes.set(true);
    this.solicitantesError.set(null);
    this.buscaRealizada.set(true);

    this.usuarioApi
      .buscarSolicitantesParaBalcao(this.buscaSolicitanteCtrl.value, 0, 20)
      .pipe(finalize(() => this.searchingSolicitantes.set(false)))
      .subscribe({
        next: (page) => this.solicitantesEncontrados.set(page.content),
        error: (err: unknown) => this.solicitantesError.set(normalizeHttpError(err)),
      });
  }

  selecionarSolicitante(sol: UsuarioResponse): void {
    if (!sol.ativo) {
      return;
    }
    this.selectedSolicitante.set(sol);
    this.identificacaoError.set('');
    if (!this.form.controls.setor.value.trim() && sol.setor) {
      this.form.controls.setor.setValue(sol.setor);
    }
  }

  limparSolicitante(): void {
    this.selectedSolicitante.set(null);
  }

  fieldError(
    controlName:
      | 'matriculaSolicitante'
      | 'titulo'
      | 'categoriaId'
      | 'prioridade'
      | 'setor'
      | 'equipamento'
      | 'descricao',
    label: string
  ): string | null {
    return getControlErrorMessage(this.form, controlName, label);
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) {
      return;
    }

    const errors: string[] = [];
    const validos: File[] = [...this.selectedFiles()];

    for (const file of files) {
      const check = validateAttachmentFile(file);
      if (!check.valid) {
        if (check.error) errors.push(check.error);
        continue;
      }
      if (!validos.some((f) => f.name === file.name && f.size === file.size)) {
        validos.push(file);
      }
    }

    this.attachmentErrors.set(errors);
    this.selectedFiles.set(validos);
    input.value = '';
  }

  removerArquivo(index: number): void {
    this.selectedFiles.update((list) => list.filter((_, idx) => idx !== index));
  }

  formatSize(bytes: number): string {
    return formatFileSize(bytes);
  }

  resetar(): void {
    this.createdChamado.set(null);
    this.failedAnexos.set([]);
    this.selectedFiles.set([]);
    this.attachmentErrors.set([]);
    this.selectedSolicitante.set(null);
    this.apiError.set(null);
    this.identificacaoError.set('');
    this.form.reset({
      matriculaSolicitante: '',
      titulo: '',
      categoriaId: '',
      prioridade: '',
      setor: '',
      equipamento: '',
      descricao: '',
    });
  }

  onSubmit(): void {
    this.apiError.set(null);
    this.identificacaoError.set('');

    const sol = this.selectedSolicitante();
    const matricula = this.form.controls.matriculaSolicitante.value.trim();
    if (!sol && !matricula) {
      this.identificacaoError.set('Selecione um solicitante na busca ou informe a matrícula.');
      this.form.markAllAsTouched();
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.submitting()) {
      return;
    }

    const raw = this.form.getRawValue();
    const files = [...this.selectedFiles()];
    this.submitting.set(true);

    this.chamadoApi
      .abrirComoAtendente({
        solicitanteId: sol ? sol.id : null,
        matriculaSolicitante: sol ? null : matricula,
        titulo: raw.titulo.trim(),
        categoriaId: raw.categoriaId,
        prioridade: raw.prioridade as Prioridade,
        setor: raw.setor.trim(),
        equipamento: raw.equipamento.trim() || null,
        descricao: raw.descricao.trim(),
      })
      .subscribe({
        next: (chamado) => {
          if (files.length === 0) {
            this.createdChamado.set(chamado);
            this.submitting.set(false);
            return;
          }
          this.enviarAnexos(chamado, files);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          const normalized = normalizeHttpError(err);
          if (normalized.fieldErrors.length > 0) {
            applyFieldErrorsToForm(this.form, normalized.fieldErrors);
          }
          this.apiError.set(normalized);
        },
      });
  }

  private enviarAnexos(chamado: ChamadoDetalheResponse, files: File[]): void {
    from(files)
      .pipe(
        concatMap((file) =>
          this.anexoApi.upload(chamado.id, file).pipe(
            catchError((err: unknown) =>
              of({ failed: true as const, fileName: file.name, message: normalizeHttpError(err).message })
            )
          )
        ),
        toArray(),
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: (results) => {
          const falhas: { fileName: string; message: string }[] = [];
          for (const item of results) {
            if ('failed' in item && item.failed) {
              falhas.push({ fileName: item.fileName, message: item.message });
            } else {
              void (item as AnexoResponse);
            }
          }
          this.failedAnexos.set(falhas);
          this.createdChamado.set(chamado);
        },
      });
  }
}
